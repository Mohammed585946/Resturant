
from django.contrib import admin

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


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ('customer_id', 'name', 'phone', 'email')
    search_fields = ('name', 'phone', 'email')


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display = (
        'employee_id',
        'name',
        'employee_role',
        'phone',
        'salary',
    )
    list_filter = ('employee_role',)
    search_fields = ('name', 'phone', 'email')


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('category_id', 'name')
    search_fields = ('name',)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        'product_id',
        'name',
        'category',
        'price',
    )
    list_filter = ('category',)
    search_fields = ('name',)


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ('unit_price',)


class PaymentInline(admin.StackedInline):
    model = Payment
    extra = 0
    max_num = 1


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        'order_id',
        'customer',
        'employee',
        'order_total',
        'order_status',
        'inventory_deducted',
        'order_date',
    )

    list_filter = ('order_status', 'order_date')
    search_fields = (
        'order_id',
        'customer__name',
        'employee__name',
    )

    readonly_fields = (
        'order_date',
        'order_total',
        'inventory_deducted',
        'order_status',
    )

    inlines = [OrderItemInline, PaymentInline]


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    list_display = (
        'item_id',
        'order',
        'product',
        'quantity',
        'unit_price',
    )
    list_filter = ('product',)
    readonly_fields = ('unit_price',)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        'payment_id',
        'order',
        'method',
        'amount',
        'payment_date',
    )
    list_filter = ('method', 'payment_date')


@admin.register(Inventory)
class InventoryAdmin(admin.ModelAdmin):
    list_display = (
        'inventory_id',
        'product',
        'quantity',
        'last_updated',
    )
    search_fields = ('product__name',)
