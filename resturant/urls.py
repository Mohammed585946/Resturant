
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    CustomerViewSet,
    EmployeeViewSet,
    CategoryViewSet,
    ProductViewSet,
    OrderViewSet,
    OrderItemViewSet,
    PaymentViewSet,
    InventoryViewSet,
)


router = DefaultRouter()

router.register('customers', CustomerViewSet, basename='customer')
router.register('employees', EmployeeViewSet, basename='employee')
router.register('categories', CategoryViewSet, basename='category')
router.register('products', ProductViewSet, basename='product')
router.register('orders', OrderViewSet, basename='order')
router.register('order-items', OrderItemViewSet, basename='orderitem')
router.register('payments', PaymentViewSet, basename='payment')
router.register('inventory', InventoryViewSet, basename='inventory')


urlpatterns = [
    path('', include(router.urls)),
]
