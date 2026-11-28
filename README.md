# 🍔 EMBER | Restaurant Management System

A full-stack restaurant management system built with **Django, Django REST Framework, HTML, CSS, and JavaScript**.

EMBER provides a customer-facing restaurant website and a REST API for managing restaurant operations, including products, categories, customers, orders, payments, employees, and inventory.

---

## ✨ Features

### 🛒 Customer Website
- Browse restaurant menu and food categories.
- Search for meals.
- View product details.
- Add products to cart.
- Update product quantities and remove items.
- Automatic cart total calculation.
- Customer checkout.
- Submit orders directly to the backend.

### ⚙️ Restaurant Management
- Customer management.
- Employee management.
- Product management.
- Category management.
- Order management.
- Order items management.
- Payment management.
- Inventory management.

### 🔌 REST API
- Django REST Framework API.
- CRUD operations for core restaurant resources.
- Order creation with multiple items.
- Automatic order total calculation.
- Order status management.
- Inventory deduction when an order moves to preparation.
- Payment validation.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Django | Backend framework |
| Django REST Framework | REST API |
| SQLite | Database |
| HTML5 | Website structure |
| CSS3 | Website styling |
| JavaScript | Frontend functionality |
| Bootstrap Icons | Icons |

---

## 📁 Project Structure

```text
ResturantSystem/
│
├── config/
│   ├── settings.py
│   ├── urls.py
│   └── ...
│
├── resturant/
│   ├── models.py
│   ├── serializers.py
│   ├── views.py
│   ├── urls.py
│   └── ...
│
├── frontend/
│   ├── index.html
│   ├── css/
│   ├── js/
│   └── customer/
│       ├── index.html
│       ├── style.css
│       └── app.js
│
├── manage.py
├── requirements.txt
└── README.md
```

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd ResturantSystem
```

### 2. Create a Virtual Environment

```bash
python -m venv venv
```

### 3. Activate the Virtual Environment

**Windows:**

```bash
venv\Scripts\activate
```

**Linux / macOS:**

```bash
source venv/bin/activate
```

### 4. Install Dependencies

```bash
python -m pip install -r requirements.txt
```

### 5. Apply Database Migrations

```bash
python manage.py migrate
```

### 6. Create a Superuser

```bash
python manage.py createsuperuser
```

### 7. Run the Django Server

```bash
python manage.py runserver
```

Backend API:

```text
http://127.0.0.1:8000/api/
```

Admin Panel:

```text
http://127.0.0.1:8000/admin/
```

---

## 🌐 Run the Customer Website

Open a new terminal:

```bash
cd frontend
python -m http.server 5500
```

Open the customer website:

```text
http://127.0.0.1:5500/customer/
```

Make sure the Django backend is running on port 8000.

---

## 🔗 API Endpoints

| Endpoint | Description |
|---|---|
| `/api/customers/` | Customers |
| `/api/employees/` | Employees |
| `/api/categories/` | Product categories |
| `/api/products/` | Products |
| `/api/orders/` | Orders |
| `/api/order-items/` | Order items |
| `/api/payments/` | Payments |
| `/api/inventory/` | Inventory |

---

## 🗄️ Database Models

The system includes the following main models:

- Customer
- Employee
- Category
- Product
- Order
- OrderItem
- Payment
- Inventory

---

## 🎯 Project Goals

- Build a practical restaurant management system.
- Connect a customer website to a Django REST API.
- Practice database relationships and REST API development.
- Manage restaurant orders and inventory.
- Develop a complete frontend and backend workflow.

---

## 👨‍💻 Author

**Mohammed Hany**

Full-Stack Web Developer

---

⭐ If you find this project useful, consider giving it a star!
