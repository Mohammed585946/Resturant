
const API = ["localhost", "127.0.0.1", ""].includes(location.hostname)
  ? "http://127.0.0.1:8000/api"
  : "https://resturant-api-7pbi.onrender.com/api";

const endpoints = {
    orders: "orders",
    products: "products",
    categories: "categories",
    customers: "customers",
    employees: "employees",
    inventory: "inventory",
    payments: "payments"
};

const titles = {
    dashboard: "لوحة التحكم",
    orders: "إدارة الطلبات",
    products: "إدارة المنتجات",
    categories: "إدارة التصنيفات",
    customers: "إدارة العملاء",
    employees: "إدارة الموظفين",
    inventory: "إدارة المخزون",
    payments: "إدارة المدفوعات"
};

let currentPage = "dashboard";
let currentData = [];
let editingId = null;

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API}/${endpoint}/`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const message = typeof data === "object"
            ? Object.values(data).flat().join(" ")
            : "حدث خطأ في الطلب";

        throw new Error(message || "Request failed");
    }

    return data;
}

function getId(item, page) {
    const keys = {
        orders: "order_id",
        products: "product_id",
        categories: "category_id",
        customers: "customer_id",
        employees: "employee_id",
        inventory: "inventory_id",
        payments: "payment_id"
    };

    return item[keys[page]] ?? item.id;
}

function money(value) {
    return `${Number(value || 0).toFixed(2)} ج.م`;
}

function notify(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => toast.classList.remove("show"), 2500);
}

async function showPage(page) {
    currentPage = page;

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === page);
    });

    document.getElementById("page-title").textContent = titles[page];

    if (page === "dashboard") {
        await loadDashboard();
    } else {
        await loadTable(page);
    }
}

async function loadDashboard() {
    try {
        const [orders, products, customers] = await Promise.all([
            apiRequest("orders"),
            apiRequest("products"),
            apiRequest("customers")
        ]);

        document.getElementById("orders-count").textContent = orders.length;
        document.getElementById("products-count").textContent = products.length;
        document.getElementById("customers-count").textContent = customers.length;

        const sales = orders
            .filter(order => order.order_status !== "Cancelled")
            .reduce((sum, order) => sum + Number(order.order_total), 0);

        document.getElementById("sales-total").textContent = money(sales);

        const recent = [...orders].reverse().slice(0, 5);
        const tbody = document.getElementById("recent-orders");

        tbody.innerHTML = recent.length
            ? recent.map(order => `
                <tr>
                    <td>#${order.order_id}</td>
                    <td>${escapeHTML(String(order.customer ?? "بدون عميل"))}</td>
                    <td>${money(order.order_total)}</td>
                    <td><span class="status">${escapeHTML(order.order_status)}</span></td>
                    <td>${new Date(order.order_date).toLocaleDateString("ar-EG")}</td>
                </tr>
            `).join("")
            : `<tr><td colspan="5">لا توجد طلبات حتى الآن</td></tr>`;

    } catch (error) {
        notify(error.message);
    }
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

async function loadTable(page) {
    try {
        const data = await apiRequest(endpoints[page]);
        currentData = Array.isArray(data) ? data : data.results || [];

        const columns = {
            orders: [
                ["رقم الطلب", item => `#${item.order_id}`],
                ["الإجمالي", item => money(item.order_total)],
                ["الحالة", item => item.order_status],
                ["التاريخ", item => new Date(item.order_date).toLocaleDateString("ar-EG")]
            ],
            products: [
                ["الاسم", item => item.name],
                ["السعر", item => money(item.price)],
                ["التصنيف", item => item.category]
            ],
            categories: [
                ["الاسم", item => item.name],
                ["الوصف", item => item.description]
            ],
            customers: [
                ["الاسم", item => item.name],
                ["الهاتف", item => item.phone],
                ["البريد", item => item.email || "-"]
            ],
            employees: [
                ["الاسم", item => item.name],
                ["الهاتف", item => item.phone],
                ["الوظيفة", item => item.employee_role],
                ["الراتب", item => money(item.salary)]
            ],
            inventory: [
                ["المنتج", item => item.product],
                ["الكمية", item => item.quantity],
                ["آخر تحديث", item => new Date(item.last_updated).toLocaleDateString("ar-EG")]
            ],
            payments: [
                ["رقم الدفع", item => item.payment_id],
                ["الطلب", item => item.order],
                ["الطريقة", item => item.method],
                ["المبلغ", item => money(item.amount)]
            ]
        };

        const fields = columns[page];

        document.getElementById("content").innerHTML = `
            <div class="section-card">
                <div class="toolbar">
                    <input class="search-input" id="search-table" placeholder="ابحث...">
                    ${page !== "inventory" && page !== "payments"
                        ? `<button class="btn-primary" onclick="openCreateModal()">
                            <i class="bi bi-plus-lg"></i> إضافة جديد
                           </button>`
                        : ""}
                </div>

                <div class="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                ${fields.map(field => `<th>${field[0]}</th>`).join("")}
                                <th>الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody id="table-body">
                            ${renderRows(currentData, fields, page)}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById("search-table").addEventListener("input", event => {
            const query = event.target.value.toLowerCase();

            const filtered = currentData.filter(item =>
                JSON.stringify(item).toLowerCase().includes(query)
            );

            document.getElementById("table-body").innerHTML =
                renderRows(filtered, fields, page);
        });

    } catch (error) {
        notify(error.message);
    }
}

function renderRows(data, fields, page) {
    if (!data.length) {
        return `<tr><td colspan="${fields.length + 1}">لا توجد بيانات</td></tr>`;
    }

    return data.map(item => {
        const id = getId(item, page);

        return `
            <tr>
                ${fields.map(field => `
                    <td>${escapeHTML(String(field[1](item) ?? "-"))}</td>
                `).join("")}
                <td>
                    ${page === "orders" ? `
                        <button class="action-btn edit-btn"
                            onclick="updateOrderStatus(${id})" title="تغيير الحالة">
                            <i class="bi bi-arrow-repeat"></i>
                        </button>
                    ` : ""}
                    <button class="action-btn edit-btn"
                        onclick="editItem('${page}', ${id})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="action-btn delete-btn"
                        onclick="deleteItem('${page}', ${id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

function formFields(page, item = {}) {
    const fields = {
        customers: [
            ["name", "الاسم", "text"],
            ["phone", "رقم الهاتف", "text"],
            ["email", "البريد الإلكتروني", "email"]
        ],
        employees: [
            ["name", "الاسم", "text"],
            ["phone", "رقم الهاتف", "text"],
            ["email", "البريد الإلكتروني", "email"],
            ["employee_role", "الوظيفة", "select", ["Manager", "Waiter", "Staff"]],
            ["salary", "الراتب", "number"]
        ],
        categories: [
            ["name", "اسم التصنيف", "text"],
            ["description", "الوصف", "textarea"]
        ],
        products: [
            ["name", "اسم المنتج", "text"],
            ["category", "رقم التصنيف", "number"],
            ["price", "السعر", "number"],
            ["description", "الوصف", "textarea"]
        ],
        orders: [
            ["customer", "رقم العميل (اختياري)", "number"],
            ["employee", "رقم الموظف (اختياري)", "number"]
        ]
    };

    return (fields[page] || []).map(([name, label, type, options]) => {
        let input;

        if (type === "select") {
            input = `
                <select class="form-control" name="${name}" required>
                    ${options.map(option => `
                        <option value="${option}" ${item[name] === option ? "selected" : ""}>
                            ${option}
                        </option>
                    `).join("")}
                </select>
            `;
        } else if (type === "textarea") {
            input = `<textarea class="form-control" name="${name}">${escapeHTML(item[name] || "")}</textarea>`;
        } else {
            input = `
                <input class="form-control" type="${type}" name="${name}"
                    value="${escapeHTML(item[name] ?? "")}"
                    ${name === "name" || name === "price" || name === "phone" ? "required" : ""}>
            `;
        }

        return `
            <div class="form-group">
                <label>${label}</label>
                ${input}
            </div>
        `;
    }).join("");
}

function openCreateModal() {
    editingId = null;

    document.getElementById("modal-title").textContent = "إضافة جديد";

    document.getElementById("modal-form").innerHTML = `
        ${formFields(currentPage)}
        <div class="form-actions">
            <button class="btn-primary" type="submit">حفظ</button>
            <button class="action-btn" type="button" onclick="closeModal()">إلغاء</button>
        </div>
    `;

    document.getElementById("modal").classList.add("show");
}

function editItem(page, id) {
    const item = currentData.find(record => getId(record, page) === id);

    if (!item) return;

    currentPage = page;
    editingId = id;

    document.getElementById("modal-title").textContent = "تعديل البيانات";

    document.getElementById("modal-form").innerHTML = `
        ${formFields(page, item)}
        <div class="form-actions">
            <button class="btn-primary" type="submit">حفظ التعديلات</button>
            <button class="action-btn" type="button" onclick="closeModal()">إلغاء</button>
        </div>
    `;

    document.getElementById("modal").classList.add("show");
}

function closeModal() {
    document.getElementById("modal").classList.remove("show");
}

document.getElementById("modal-form").addEventListener("submit", async event => {
    event.preventDefault();

    const formData = new FormData(event.target);
    const payload = Object.fromEntries(formData.entries());

    for (const key of ["category", "customer", "employee", "salary", "price"]) {
        if (payload[key] === "") delete payload[key];
        else if (payload[key] !== undefined) payload[key] = Number(payload[key]);
    }

    try {
        const endpoint = endpoints[currentPage];
        const method = editingId ? "PATCH" : "POST";
        const url = editingId ? `${endpoint}/${editingId}/` : endpoint;

        await apiRequest(url, {
            method,
            body: JSON.stringify(payload)
        });

        closeModal();
        notify("تم حفظ البيانات بنجاح");
        await loadTable(currentPage);

    } catch (error) {
        notify(error.message);
    }
});

async function deleteItem(page, id) {
    if (!confirm("هل أنت متأكد من حذف هذا العنصر؟")) return;

    try {
        await apiRequest(`${endpoints[page]}/${id}/`, {
            method: "DELETE"
        });

        notify("تم الحذف بنجاح");
        await loadTable(page);

    } catch (error) {
        notify(error.message);
    }
}

async function updateOrderStatus(id) {
    const order = currentData.find(item => item.order_id === id);
    if (!order) return;

    const transitions = {
        Pending: ["Preparing", "Cancelled"],
        Preparing: ["Ready"],
        Ready: ["Delivered"],
        Delivered: [],
        Cancelled: []
    };

    const options = transitions[order.order_status] || [];

    if (!options.length) {
        notify("لا توجد حالات تالية متاحة");
        return;
    }

    const nextStatus = prompt(
        `الحالة الحالية: ${order.order_status}\nالحالات المتاحة: ${options.join(", ")}`
    );

    if (!options.includes(nextStatus)) {
        notify("الحالة غير صحيحة");
        return;
    }

    try {
        await apiRequest(`orders/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ order_status: nextStatus })
        });

        notify("تم تحديث حالة الطلب");
        await loadTable("orders");

    } catch (error) {
        notify(error.message);
    }
}

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        showPage(link.dataset.page);
    });
});

showPage("dashboard");
