"""Fills an empty database with FAKE demo data (made-up names, phones and emails)."""
from decimal import Decimal

from django.core.management.base import BaseCommand

from resturant.models import (
    Category,
    Customer,
    Employee,
    Inventory,
    Order,
    OrderItem,
    Payment,
    Product,
)


class Command(BaseCommand):
    help = "Create fake demo data if the database is empty."

    def handle(self, *args, **options):
        if Category.objects.exists():
            self.stdout.write("Data already present, skipping demo seed.")
            return

        menu = {
            "Starters": [("Demo Garlic Bread", "3.50"), ("Demo Tomato Soup", "4.25")],
            "Main Dishes": [("Demo Grilled Chicken", "11.00"), ("Demo Beef Burger", "9.50"), ("Demo Pasta", "8.75")],
            "Drinks": [("Demo Lemonade", "2.50"), ("Demo Iced Tea", "2.25")],
            "Desserts": [("Demo Chocolate Cake", "4.75")],
        }
        products = []
        for cat_name, items in menu.items():
            cat = Category.objects.create(name=cat_name, description=f"Demo {cat_name.lower()}")
            for name, price in items:
                p = Product.objects.create(
                    category=cat, name=name, price=Decimal(price), description="Fake demo item"
                )
                Inventory.objects.create(product=p, quantity=50)
                products.append(p)

        customers = [
            Customer.objects.create(name="Sample Customer One", phone="0100000001", email="customer1@example.com"),
            Customer.objects.create(name="Sample Customer Two", phone="0100000002", email="customer2@example.com"),
        ]
        employees = [
            Employee.objects.create(name="Sample Manager", phone="0100000011", email="manager@example.com",
                                    employee_role="Manager", salary=Decimal("1000.00")),
            Employee.objects.create(name="Sample Waiter", phone="0100000012", email="waiter@example.com",
                                    employee_role="Waiter", salary=Decimal("500.00")),
        ]

        specs = [
            (customers[0], employees[1], "Delivered", [(products[2], 2), (products[5], 2)], "Cash"),
            (customers[1], employees[1], "Preparing", [(products[3], 1), (products[6], 1)], None),
        ]
        for customer, employee, status, lines, method in specs:
            order = Order.objects.create(
                customer=customer, employee=employee, order_status=status, inventory_deducted=True
            )
            total = Decimal("0")
            for product, qty in lines:
                OrderItem.objects.create(order=order, product=product, quantity=qty, unit_price=product.price)
                total += product.price * qty
            order.order_total = total
            order.save()
            if method:
                Payment.objects.create(order=order, method=method, amount=total)
        self.stdout.write("Seeded fake demo data.")
