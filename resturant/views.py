
from decimal import Decimal

from django.db import transaction
from django.db.models import Sum, F, DecimalField
from django.shortcuts import get_object_or_404

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import (
    Customer,
    Employee,
    Category,
    Product,
    Order,
    OrderItem,
    Payment,
    Inventory,
)

from .serializers import (
    CustomerSerializer,
    EmployeeSerializer,
    CategorySerializer,
    ProductSerializer,
    OrderSerializer,
    OrderItemSerializer,
    PaymentSerializer,
    InventorySerializer,
)


# ==============================
# ORDER TOTAL
# ==============================

def recalculate_order_total(order_id):
    total = OrderItem.objects.filter(
        order_id=order_id
    ).aggregate(
        total=Sum(
            F('quantity') * F('unit_price'),
            output_field=DecimalField(
                max_digits=12,
                decimal_places=2
            )
        )
    )['total']

    Order.objects.filter(pk=order_id).update(
        order_total=total or Decimal('0.00')
    )


# ==============================
# INVENTORY MANAGEMENT
# ==============================

def deduct_order_inventory(order):
    items = list(
        OrderItem.objects.filter(
            order=order
        ).select_related('product')
    )

    if not items:
        raise ValidationError("Cannot prepare an empty order.")

    product_quantities = {}

    for item in items:
        product_id = item.product_id

        product_quantities[product_id] = (
            product_quantities.get(product_id, 0) + item.quantity
        )

    inventories = {}

    for product_id in sorted(product_quantities):
        try:
            inventory = Inventory.objects.select_for_update().get(
                product_id=product_id
            )
        except Inventory.DoesNotExist:
            raise ValidationError(
                f"Inventory not found for product {product_id}."
            )

        required = product_quantities[product_id]

        if inventory.quantity < required:
            raise ValidationError(
                f"Insufficient stock for product {product_id}. "
                f"Available: {inventory.quantity}, Required: {required}."
            )

        inventories[product_id] = inventory

    for product_id, required in product_quantities.items():
        updated = Inventory.objects.filter(
            pk=inventories[product_id].pk,
            quantity__gte=required
        ).update(
            quantity=F('quantity') - required
        )

        if updated != 1:
            raise ValidationError(
                f"Insufficient stock for product {product_id}."
            )

    order.inventory_deducted = True
    order.save(update_fields=['inventory_deducted'])


# ==============================
# ORDER EDIT VALIDATION
# ==============================

def ensure_order_editable(order):
    if order.order_status != 'Pending':
        raise ValidationError(
            "Only pending orders can be modified."
        )

    if order.inventory_deducted:
        raise ValidationError(
            "Cannot modify an order after inventory deduction."
        )

    if Payment.objects.filter(order=order).exists():
        raise ValidationError(
            "Cannot modify an order after payment."
        )


# ==============================
# CUSTOMER
# ==============================

class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer


# ==============================
# EMPLOYEE
# ==============================

class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.all()
    serializer_class = EmployeeSerializer


# ==============================
# CATEGORY
# ==============================

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


# ==============================
# PRODUCT
# ==============================

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related('category').all()
    serializer_class = ProductSerializer


# ==============================
# ORDER
# ==============================

class OrderViewSet(viewsets.ModelViewSet):
    queryset = (
        Order.objects
        .select_related('customer', 'employee')
        .prefetch_related('items')
        .all()
    )

    serializer_class = OrderSerializer

    @action(
        detail=False,
        methods=["post"],
        url_path="create-with-items"
    )
    def create_with_items(self, request):
        customer_id = request.data.get("customer")
        items_data = request.data.get("items")

        if not customer_id:
            return Response(
                {"error": "Customer is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not isinstance(items_data, list) or not items_data:
            return Response(
                {"error": "Order must contain at least one item."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate customer
        customer = get_object_or_404(
            Customer,
            pk=customer_id
        )

        validated_items = []
        used_products = set()

        # Validate all products before creating the order
        for item in items_data:
            if not isinstance(item, dict):
                return Response(
                    {"error": "Invalid item format."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            product_id = item.get("product")
            quantity = item.get("quantity")

            if not product_id or quantity is None:
                return Response(
                    {"error": "Product and quantity are required."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if isinstance(quantity, bool):
                return Response(
                    {"error": "Quantity must be a positive integer."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            try:
                quantity = int(quantity)
            except (TypeError, ValueError):
                return Response(
                    {"error": "Invalid quantity."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if quantity <= 0:
                return Response(
                    {"error": "Quantity must be greater than zero."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if str(product_id) in used_products:
                return Response(
                    {"error": "Duplicate products are not allowed."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            used_products.add(str(product_id))

            product = get_object_or_404(
                Product,
                pk=product_id
            )

            validated_items.append({
                "product": product,
                "quantity": quantity
            })

        # Create order and all its items atomically
        with transaction.atomic():
            order = Order.objects.create(
                customer=customer,
                order_status="Pending",
                inventory_deducted=False,
                order_total=Decimal("0.00")
            )

            for item in validated_items:
                OrderItem.objects.create(
                    order=order,
                    product=item["product"],
                    quantity=item["quantity"],
                    unit_price=item["product"].price
                )

            recalculate_order_total(order.order_id)
            order.refresh_from_db()

            return Response(
                OrderSerializer(order).data,
                status=status.HTTP_201_CREATED
            )

    def perform_create(self, serializer):
        serializer.save(
            order_status='Pending',
            inventory_deducted=False,
            order_total=Decimal('0.00')
        )

    def perform_update(self, serializer):
        with transaction.atomic():
            current_order = Order.objects.select_for_update().get(
                pk=self.get_object().pk
            )

            old_status = current_order.order_status

            new_status = serializer.validated_data.get(
                'order_status',
                old_status
            )

            allowed_transitions = {
                'Pending': ['Preparing', 'Cancelled'],
                'Preparing': ['Ready'],
                'Ready': ['Delivered'],
                'Delivered': [],
                'Cancelled': [],
            }

            if (
                new_status != old_status
                and new_status not in allowed_transitions.get(old_status, [])
            ):
                raise ValidationError(
                    f"Cannot change order status from {old_status} "
                    f"to {new_status}."
                )

            if new_status == 'Cancelled':
                if current_order.inventory_deducted:
                    raise ValidationError(
                        "Cannot cancel an order after inventory deduction."
                    )

                if Payment.objects.filter(order=current_order).exists():
                    raise ValidationError(
                        "Cannot cancel a paid order."
                    )

            if (
                old_status == 'Pending'
                and new_status == 'Preparing'
                and not current_order.inventory_deducted
            ):
                deduct_order_inventory(current_order)

                current_order.refresh_from_db(
                    fields=['inventory_deducted']
                )

            serializer.save(
                inventory_deducted=current_order.inventory_deducted
            )


# ==============================
# ORDER ITEMS
# ==============================

class OrderItemViewSet(viewsets.ModelViewSet):
    queryset = OrderItem.objects.select_related(
        'order', 'product'
    ).all()

    serializer_class = OrderItemSerializer

    def perform_create(self, serializer):
        with transaction.atomic():
            order = Order.objects.select_for_update().get(
                pk=serializer.validated_data['order'].pk
            )

            ensure_order_editable(order)

            item = serializer.save()
            recalculate_order_total(item.order_id)

    def perform_update(self, serializer):
        with transaction.atomic():
            old_item = self.get_object()

            old_order = Order.objects.select_for_update().get(
                pk=old_item.order_id
            )

            new_order_id = serializer.validated_data.get(
                'order',
                old_order
            ).pk

            new_order = Order.objects.select_for_update().get(
                pk=new_order_id
            )

            ensure_order_editable(old_order)

            if new_order.pk != old_order.pk:
                ensure_order_editable(new_order)

            item = serializer.save()

            recalculate_order_total(old_order.pk)

            if item.order_id != old_order.pk:
                recalculate_order_total(item.order_id)

    def perform_destroy(self, instance):
        with transaction.atomic():
            order = Order.objects.select_for_update().get(
                pk=instance.order_id
            )

            ensure_order_editable(order)

            order_id = order.pk

            instance.delete()

            recalculate_order_total(order_id)


# ==============================
# PAYMENT
# ==============================

class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.select_related('order').all()
    serializer_class = PaymentSerializer


# ==============================
# INVENTORY
# ==============================

class InventoryViewSet(viewsets.ModelViewSet):
    queryset = Inventory.objects.select_related('product').all()
    serializer_class = InventorySerializer
