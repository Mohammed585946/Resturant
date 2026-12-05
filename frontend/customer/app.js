
/* =========================================
   EMBER RESTAURANT - CUSTOMER APP
========================================= */

const API = ["localhost", "127.0.0.1", ""].includes(location.hostname)
  ? "http://127.0.0.1:8000/api"
  : "https://resturant-api-7pbi.onrender.com/api";

/* =========================================
   PRODUCT IMAGES
========================================= */

const PRODUCT_IMAGES = {
    "Classic Burger":
        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85",

    "Classic Beef Burger":
        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=85",

    "Double Cheese Burger":
        "https://upload.wikimedia.org/wikipedia/commons/b/b2/Classic_double_cheeseburger.jpg",

    "Chicken Burger":
        "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=900&q=85",

    "Margherita Pizza":
        "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=900&q=85",

    "Pepperoni Pizza":
        "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=900&q=85",

    "Chicken BBQ Pizza":
        "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=900&q=85",

    "Crispy Chicken Meal":
        "https://media-assets.swiggy.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_600/FOOD_CATALOG/IMAGES/CMS/2025/7/8/6aad1159-1ece-41b2-b2e6-c25dacbcfdd1_1526dd67-88f4-43bc-bcca-0bfdb4e1cdb8.jpg",

    "Grilled Chicken Meal":
        "https://images.deliveryhero.io/image/global-menu-service/FP_BD/vendor/r3ih/PRODUCT/10017148/79da19ae-94cd-4e45-80be-c74d327bc5d7.jpg?width=600",

    "Chicken Shawarma":
        "https://media-assets.swiggy.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_600/FOOD_CATALOG/IMAGES/CMS/2026/2/10/5c8c7b45-93f5-469e-8863-67352b46ab72_17c0265f-8ffa-4c9c-8342-36a88f1596f7.png",

    "Alfredo Pasta":
        "https://myhomemaderecipe.com/assets/images/Ultimate-Comfort-Food-with-Chicken-Alfredo-hero.jpg",

    "Spaghetti Bolognese":
        "https://api.delporto.de/media/31/conversions/Gemini_Generated_Image_ocz78tocz78tocz7-circle.jpg",

    "Mac and Cheese":
        "https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=900&q=85",

    "French Fries":
        "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=900&q=85",

    "Onion Rings":
        "https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=900&q=85",

    "Chicken Strips":
        "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=900&q=85"
};

const DEFAULT_PRODUCT_IMAGE =
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=85";


/* =========================================
   APP STATE
========================================= */

let products = [];
let categories = [];
let cart = [];

let activeCategory = "all";
let isSubmittingOrder = false;
let selectedProduct = null;
let detailsQuantity = 1;


/* =========================================
   HTML ELEMENTS
========================================= */

const productGrid = document.getElementById("productGrid");
const categoryList = document.getElementById("categoryList");
const menuStatus = document.getElementById("menuStatus");

const searchInput = document.getElementById("searchInput");

const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const cartTotal = document.getElementById("cartTotal");

const cartDrawer = document.getElementById("cartDrawer");
const cartBackdrop = document.getElementById("cartBackdrop");

const checkoutModal = document.getElementById("checkoutModal");
const checkoutForm = document.getElementById("checkoutForm");


/* =========================================
   HELPER FUNCTIONS
========================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


function money(value) {
    return `${Number(value || 0).toFixed(2)} EGP`;
}


function getProductImage(productName) {
    return PRODUCT_IMAGES[productName] || DEFAULT_PRODUCT_IMAGE;
}


function getList(data) {
    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data.results)) {
        return data.results;
    }

    return [];
}


/* =========================================
   API REQUEST
========================================= */

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API}/${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const errorMessage =
            data.detail ||
            Object.values(data)
                .flat()
                .filter(Boolean)
                .join(" ") ||
            `Request failed: ${response.status}`;

        throw new Error(errorMessage);
    }

    return data;
}


/* =========================================
   TOAST NOTIFICATIONS
========================================= */

function showToast(message, type = "success") {
    const toast = document.getElementById("toast");

    if (!toast) {
        alert(message);
        return;
    }

    toast.textContent = message;
    toast.className = `toast show ${type}`;

    clearTimeout(showToast.timeout);

    showToast.timeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}


/* =========================================
   LOAD MENU
========================================= */

async function loadMenu() {
    if (menuStatus) {
        menuStatus.textContent = "Loading menu...";
        menuStatus.style.display = "block";
    }

    try {
        const [categoriesData, productsData] = await Promise.all([
            apiRequest("categories/"),
            apiRequest("products/")
        ]);

        categories = getList(categoriesData);
        products = getList(productsData);

        renderCategories();
        renderProducts();

        if (menuStatus) {
            menuStatus.style.display = "none";
        }

    } catch (error) {
        console.error("Menu loading error:", error);

        if (menuStatus) {
            menuStatus.textContent =
                "Unable to load menu. Please check the server.";

            menuStatus.style.display = "block";
        }

        showToast("Could not load menu.", "error");
    }
}


/* =========================================
   RENDER CATEGORIES
========================================= */

function renderCategories() {
    if (!categoryList) return;

    const allButton = `
        <button
            type="button"
            class="category-chip ${activeCategory === "all" ? "active" : ""}"
            onclick="filterCategory('all')">
            All
        </button>
    `;

    const categoryButtons = categories.map(category => {
        const categoryId = category.category_id;

        return `
            <button
                type="button"
                class="category-chip ${
                    String(activeCategory) === String(categoryId) ? "active" : ""
                }"
                onclick="filterCategory('${categoryId}')">
                ${escapeHTML(category.name)}
            </button>
        `;
    }).join("");

    categoryList.innerHTML = allButton + categoryButtons;
}


function filterCategory(categoryId) {
    activeCategory = categoryId;

    renderCategories();
    renderProducts();
}


/* =========================================
   RENDER PRODUCTS
========================================= */

function renderProducts() {
    if (!productGrid) return;

    const searchTerm = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const filteredProducts = products.filter(product => {
        const productCategory =
            typeof product.category === "object"
                ? product.category?.category_id
                : product.category;

        const matchesCategory =
            activeCategory === "all" ||
            String(productCategory) === String(activeCategory);

        const matchesSearch =
            String(product.name || "").toLowerCase().includes(searchTerm) ||
            String(product.description || "").toLowerCase().includes(searchTerm);

        return matchesCategory && matchesSearch;
    });

    if (filteredProducts.length === 0) {
        productGrid.innerHTML = `
            <p class="empty-message">No dishes found.</p>
        `;
        return;
    }

    productGrid.innerHTML = filteredProducts.map(product => `
        <article class="product-card">

            <div class="product-image">
                <img
                    src="${getProductImage(product.name)}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy"
                    onerror="this.onerror=null;this.src='${DEFAULT_PRODUCT_IMAGE}'"
                >
            </div>

            <div class="product-info">

                <h3>${escapeHTML(product.name)}</h3>

                <p>${escapeHTML(product.description || "")}</p>

                <div class="product-bottom">

                    <strong>${money(product.price)}</strong>

                    <div class="product-actions">

                        <button
                            type="button"
                            class="details-button"
                            onclick="openProductDetails(${Number(product.product_id)})">
                            Details
                            <i class="bi bi-eye"></i>
                        </button>

                        <button
                            type="button"
                            onclick="addToCart(${Number(product.product_id)})">
                            <i class="bi bi-bag-plus"></i>
                            Add to cart
                        </button>

                    </div>

                </div>

            </div>

        </article>
    `).join("");
}


/* =========================================
   PRODUCT DETAILS POPUP
========================================= */

function openProductDetails(productId) {
    selectedProduct = products.find(product =>
        Number(product.product_id) === Number(productId)
    );

    if (!selectedProduct) {
        showToast("Product not found.", "error");
        return;
    }

    detailsQuantity = 1;

    document.getElementById("detailsImage").src =
        getProductImage(selectedProduct.name);

    document.getElementById("detailsImage").alt =
        selectedProduct.name;

    document.getElementById("detailsName").textContent =
        selectedProduct.name;

    document.getElementById("detailsDescription").textContent =
        selectedProduct.description || "A delicious meal prepared fresh for you.";

    document.getElementById("detailsPrice").textContent =
        money(selectedProduct.price);

    updateDetailsQuantity();

    document.getElementById("productModal").classList.add("open");

    document.body.classList.add("modal-open");
}


function closeProductDetails() {
    document.getElementById("productModal")?.classList.remove("open");

    document.body.classList.remove("modal-open");

    selectedProduct = null;
}


function changeDetailsQuantity(change) {
    detailsQuantity = Math.max(1, detailsQuantity + change);

    updateDetailsQuantity();
}


function updateDetailsQuantity() {
    const quantityElement = document.getElementById("detailsQuantity");

    if (quantityElement) {
        quantityElement.textContent = detailsQuantity;
    }
}


function addDetailsToCart() {
    if (!selectedProduct) return;

    const existingItem = cart.find(item =>
        Number(item.productId) === Number(selectedProduct.product_id)
    );

    if (existingItem) {
        existingItem.quantity += detailsQuantity;

    } else {
        cart.push({
            productId: selectedProduct.product_id,
            name: selectedProduct.name,
            price: Number(selectedProduct.price),
            quantity: detailsQuantity
        });
    }

    const productName = selectedProduct.name;
    const quantity = detailsQuantity;

    saveCart();
    closeProductDetails();

    showToast(`${quantity} x ${productName} added to cart`);
}


/* =========================================
   CART
========================================= */

function saveCart() {
    renderCart();
}


function getCartTotal() {
    return cart.reduce((total, item) => {
        return total + Number(item.price) * Number(item.quantity);
    }, 0);
}


function addToCart(productId) {
    const product = products.find(item =>
        Number(item.product_id) === Number(productId)
    );

    if (!product) {
        showToast("Product not found.", "error");
        return;
    }

    const existingItem = cart.find(item =>
        Number(item.productId) === Number(productId)
    );

    if (existingItem) {
        existingItem.quantity += 1;

    } else {
        cart.push({
            productId: product.product_id,
            name: product.name,
            price: Number(product.price),
            quantity: 1
        });
    }

    saveCart();

    showToast(`${product.name} added to cart`);
}


/* =========================================
   CHANGE QUANTITY
========================================= */

function changeQuantity(productId, change) {
    const item = cart.find(product =>
        Number(product.productId) === Number(productId)
    );

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        cart = cart.filter(product =>
            Number(product.productId) !== Number(productId)
        );
    }

    saveCart();
}


/* =========================================
   REMOVE FROM CART
========================================= */

function removeFromCart(productId) {
    cart = cart.filter(item =>
        Number(item.productId) !== Number(productId)
    );

    saveCart();
}


/* =========================================
   RENDER CART
========================================= */

function renderCart() {
    if (cartItems) {
        if (cart.length === 0) {
            cartItems.innerHTML = `
                <div class="empty-cart">
                    <i class="bi bi-bag-x"></i>
                    <h3>Your cart is empty</h3>
                    <p>Add something delicious from our menu.</p>
                </div>
            `;

        } else {
            cartItems.innerHTML = cart.map(item => `
                <div class="cart-item">

                    <img
                        src="${getProductImage(item.name)}"
                        alt="${escapeHTML(item.name)}"
                        onerror="this.onerror=null;this.src='${DEFAULT_PRODUCT_IMAGE}'">

                    <div class="cart-item-info">

                        <h4>${escapeHTML(item.name)}</h4>

                        <p>${money(item.price)}</p>

                        <div class="quantity-controls">

                            <button
                                type="button"
                                onclick="changeQuantity(${Number(item.productId)}, -1)">
                                −
                            </button>

                            <span>${Number(item.quantity)}</span>

                            <button
                                type="button"
                                onclick="changeQuantity(${Number(item.productId)}, 1)">
                                +
                            </button>

                        </div>

                    </div>

                    <div class="cart-item-actions">

                        <strong>
                            ${money(item.price * item.quantity)}
                        </strong>

                        <button
                            type="button"
                            onclick="removeFromCart(${Number(item.productId)})"
                            aria-label="Remove item">
                            <i class="bi bi-trash"></i>
                        </button>

                    </div>

                </div>
            `).join("");
        }
    }

    const totalCount = cart.reduce(
        (sum, item) => sum + Number(item.quantity),
        0
    );

    if (cartCount) {
        cartCount.textContent = totalCount;
    }

    if (cartTotal) {
        cartTotal.textContent = money(getCartTotal());
    }

    const checkoutButton = document.getElementById("checkoutBtn");

    if (checkoutButton) {
        checkoutButton.disabled = cart.length === 0;
    }

    const checkoutTotal = document.getElementById("checkoutTotal");

    if (checkoutTotal) {
        checkoutTotal.textContent = money(getCartTotal());
    }
}


/* =========================================
   OPEN CART
========================================= */

function openCart() {
    cartDrawer?.classList.add("open");
    cartBackdrop?.classList.add("active");

    document.body.classList.add("cart-open");

    renderCart();
}


/* =========================================
   CLOSE CART
========================================= */

function closeCart() {
    cartDrawer?.classList.remove("open");
    cartBackdrop?.classList.remove("active");

    document.body.classList.remove("cart-open");
}


/* =========================================
   OPEN CHECKOUT
========================================= */

function openCheckout() {
    if (cart.length === 0) {
        showToast("Your cart is empty.", "error");
        return;
    }

    closeCart();

    const checkoutTotal = document.getElementById("checkoutTotal");

    if (checkoutTotal) {
        checkoutTotal.textContent = money(getCartTotal());
    }

    checkoutModal?.classList.add("open");
}


/* =========================================
   CLOSE CHECKOUT
========================================= */

function closeCheckout() {
    checkoutModal?.classList.remove("open");
}


/* =========================================
   GET OR CREATE CUSTOMER
========================================= */

async function getOrCreateCustomer(name, phone, email) {
    if (email) {
        const customersData = await apiRequest("customers/");

        const customers = getList(customersData);

        const existingCustomer = customers.find(customer =>
            String(customer.email || "").toLowerCase() === email.toLowerCase()
        );

        if (existingCustomer) {
            return existingCustomer.customer_id;
        }
    }

    const customer = await apiRequest("customers/", {
        method: "POST",

        body: JSON.stringify({
            name: name,
            phone: phone,
            email: email || null
        })
    });

    return customer.customer_id;
}


/* =========================================
   SUBMIT ORDER
========================================= */

async function submitOrder(event) {
    event.preventDefault();

    if (isSubmittingOrder) return;

    if (!cart.length) {
        showToast("Your cart is empty!", "error");
        return;
    }

    const name = document.getElementById("customerName").value.trim();
    const phone = document.getElementById("customerPhone").value.trim();
    const email = document.getElementById("customerEmail").value.trim();

    if (!name || !phone) {
        showToast("Please enter your name and phone.", "error");
        return;
    }

    isSubmittingOrder = true;

    const placeOrderBtn = document.getElementById("placeOrderBtn");

    if (placeOrderBtn) {
        placeOrderBtn.disabled = true;

        placeOrderBtn.innerHTML = `
            <span>Processing...</span>
            <i class="bi bi-arrow-repeat"></i>
        `;
    }

    try {
        const customerId = await getOrCreateCustomer(
            name,
            phone,
            email
        );

        const order = await apiRequest("orders/create-with-items/", {
            method: "POST",

            body: JSON.stringify({
                customer: customerId,

                items: cart.map(item => ({
                    product: item.productId,
                    quantity: item.quantity
                }))
            })
        });

        cart = [];

        saveCart();

        closeCheckout();

        document.getElementById("checkoutForm").reset();

        showToast(`Order #${order.order_id} placed successfully!`);

    } catch (error) {
        console.error("Order Error:", error);

        showToast(
            error.message || "Failed to place order.",
            "error"
        );

    } finally {
        isSubmittingOrder = false;

        if (placeOrderBtn) {
            placeOrderBtn.disabled = false;

            placeOrderBtn.innerHTML = `
                <span>Place My Order</span>
                <i class="bi bi-arrow-right"></i>
            `;
        }
    }
}


/* =========================================
   EVENT LISTENERS
========================================= */

if (searchInput) {
    searchInput.addEventListener("input", renderProducts);
}

if (checkoutForm) {
    checkoutForm.addEventListener("submit", submitOrder);

} else {
    console.error("CHECKOUT FORM NOT FOUND!");
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeCart();
        closeCheckout();
        closeProductDetails();
    }
});


/* =========================================
   INITIALIZE APP
========================================= */

renderCart();
loadMenu();
