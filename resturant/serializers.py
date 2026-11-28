
from rest_framework import serializers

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


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = '__all__'


class EmployeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employee
        fields = '__all__'


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = '__all__'


class OrderItemSerializer(serializers.ModelSerializer):
    subtotal = serializers.ReadOnlyField()

    class Meta:
        model = OrderItem
        fields = '__all__'
        read_only_fields = ('unit_price',)

    def create(self, validated_data):
        product = validated_data['product']

        validated_data['unit_price'] = product.price

        return super().create(validated_data)

    def update(self, instance, validated_data):
        product = validated_data.get(
            'product',
            instance.product
        )

        validated_data['unit_price'] = product.price

        return super().update(instance, validated_data)


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = '__all__'
        read_only_fields = (
            'order_total',
            'inventory_deducted',
            'order_date',
        )


class PaymentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Payment
        fields = '__all__'
        read_only_fields = ('payment_date',)

    def validate(self, data):
        order = data.get(
            'order',
            self.instance.order if self.instance else None
        )

        amount = data.get(
            'amount',
            self.instance.amount if self.instance else None
        )

        if order.order_total <= 0:
            raise serializers.ValidationError(
                "Cannot pay for an empty order."
            )

        if amount != order.order_total:
            raise serializers.ValidationError(
                "Payment amount must equal the order total."
            )

        existing_payment = Payment.objects.filter(
            order=order
        )

        if self.instance:
            existing_payment = existing_payment.exclude(
                pk=self.instance.pk
            )

        if existing_payment.exists():
            raise serializers.ValidationError(
                "This order already has a payment."
            )

        return data


class InventorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Inventory
        fields = '__all__'
