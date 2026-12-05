
/* =========================================
   CARTLY - E-COMMERCE STORE
   Frontend demo using FakeStoreAPI
========================================= */

const API_URL = "https://fakestoreapi.com/products";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const getData = (key, fallback = []) => {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
};

const saveData = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
};

let products = [];
let cart = getData("cartly_cart").map(item => ({
    ...item,
    id: Number(item.id),
    quantity: Number(item.quantity)
}));
let wishlist = getData("cartly_wishlist").map(Number);
let orders = getData("cartly_orders");
let currentUser = getData("cartly_user", null);

let activeCategory = "all";
let searchTerm = "";
let currentAuthMode = "login";
let pendingOrder = null;

/* ---------- HELPERS ---------- */

function formatPrice(price) {
    return "$" + Number(price).toFixed(2);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function toast(message, icon = "✓") {
    const element = $("#toast");
    if (!element) return;

    $("#toastIcon").textContent = icon;
    $("#toastMessage").textContent = message;
    element.classList.add("show");

    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => {
        element.classList.remove("show");
    }, 2600);
}

function openModal(id) {
    document.getElementById(id)?.classList.add("show");
}

function closeModal(id) {
    document.getElementById(id)?.classList.remove("show");
}

function persistShoppingData() {
    saveData("cartly_cart", cart);
    saveData("cartly_wishlist", wishlist);
    updateCounts();
    updateCart();
}

function updateCounts() {
    const cartCount = cart.reduce(
        (sum, item) => sum + Number(item.quantity),
        0
    );

    if ($("#cartCount")) $("#cartCount").textContent = cartCount;
    if ($("#drawerCartCount")) $("#drawerCartCount").textContent = cartCount;
    if ($("#wishlistCount")) $("#wishlistCount").textContent = wishlist.length;
}

/* ---------- PRODUCT API ---------- */

async function loadProducts() {
    const loading = $("#loading");
    const container = $("#productContainer");

    if (!container) return;

    if (loading) loading.hidden = false;

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to load products");
        }

        products = await response.json();

        renderProducts();
        renderWishlist();
        updateCounts();
        updateCart();

    } catch (error) {
        console.error(error);

        container.innerHTML = `
            <div class="empty-state">
                <span>⚠️</span>
                <h3>Couldn't load products</h3>
                <p>Please check your internet connection and try again.</p>
                <button class="primary-btn" id="retryProducts">
                    Try Again
                </button>
            </div>
        `;

        $("#retryProducts")?.addEventListener("click", loadProducts);

    } finally {
        if (loading) loading.hidden = true;
    }
}

/* ---------- PRODUCT FILTERING ---------- */

function getFilteredProducts() {
    let result = [...products];

    if (activeCategory !== "all") {
        result = result.filter(product =>
            product.category.toLowerCase() === activeCategory.toLowerCase()
        );
    }

    if (searchTerm) {
        result = result.filter(product =>
            product.title.toLowerCase().includes(searchTerm) ||
            product.category.toLowerCase().includes(searchTerm) ||
            product.description.toLowerCase().includes(searchTerm)
        );
    }

    const sort = $("#sortFilter")?.value || "default";

    if (sort === "low-high") {
        result.sort((a, b) => a.price - b.price);
    }

    if (sort === "high-low") {
        result.sort((a, b) => b.price - a.price);
    }

    if (sort === "rating") {
        result.sort((a, b) => b.rating.rate - a.rating.rate);
    }

    if (sort === "name") {
        result.sort((a, b) => a.title.localeCompare(b.title));
    }

    return result;
}

/* ---------- PRODUCT DISPLAY ---------- */

function renderProducts() {
    const container = $("#productContainer");
    if (!container) return;

    const filtered = getFilteredProducts();

    if ($("#productCount")) {
        $("#productCount").textContent =
            `${filtered.length} products found`;
    }

    if (!filtered.length) {
        container.innerHTML = `
            <div class="empty-state">
                <span>🔍</span>
                <h3>No products found</h3>
                <p>Try changing your search or category.</p>
                <button class="secondary-btn" id="clearFiltersBtnInner">
                    Clear Filters
                </button>
            </div>
        `;

        $("#clearFiltersBtnInner")?.addEventListener("click", clearFilters);
        return;
    }

    container.innerHTML = filtered.map(product => {
        const isWishlisted = wishlist.includes(Number(product.id));

        return `
            <article class="product-card">

                <div class="product-image-wrapper">

                    <span class="product-badge">POPULAR</span>

                    <button
                        type="button"
                        class="product-wishlist ${isWishlisted ? "active" : ""}"
                        data-wishlist="${product.id}"
                        aria-label="${isWishlisted ? "Remove from wishlist" : "Add to wishlist"}">
                        ${isWishlisted ? "♥" : "♡"}
                    </button>

                    <img
                        src="${escapeHTML(product.image)}"
                        alt="${escapeHTML(product.title)}"
                        loading="lazy">

                </div>

                <div class="product-details">

                    <span class="product-category">
                        ${escapeHTML(product.category)}
                    </span>

                    <h3 class="product-title">
                        ${escapeHTML(product.title)}
                    </h3>

                    <div class="product-rating">
                        ★★★★★
                        <span>
                            ${product.rating.rate}
                            (${product.rating.count} reviews)
                        </span>
                    </div>

                    <div class="product-bottom">

                        <span class="product-price">
                            ${formatPrice(product.price)}
                        </span>

                        <button
                            type="button"
                            class="add-cart-btn"
                            data-add-cart="${product.id}">
                            + Add
                        </button>

                    </div>
                </div>
            </article>
        `;
    }).join("");
}

/* ---------- PRODUCT BUTTON EVENTS ---------- */

document.addEventListener("click", event => {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const wishlistButton = target.closest("[data-wishlist]");

    if (wishlistButton) {
        event.preventDefault();
        event.stopPropagation();

        toggleWishlist(Number(wishlistButton.dataset.wishlist));
        return;
    }

    const cartButton = target.closest("[data-add-cart]");

    if (cartButton) {
        event.preventDefault();

        addToCart(Number(cartButton.dataset.addCart));
    }
});

/* ---------- FILTERS ---------- */

function clearFilters() {
    activeCategory = "all";
    searchTerm = "";

    if ($("#searchInput")) $("#searchInput").value = "";
    if ($("#sortFilter")) $("#sortFilter").value = "default";

    $$(".filter-tab").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.category === "all"
        );
    });

    renderProducts();
}

$("#clearFiltersBtn")?.addEventListener("click", clearFilters);

$$(".filter-tab").forEach(button => {
    button.addEventListener("click", () => {
        activeCategory = button.dataset.category || "all";

        $$(".filter-tab").forEach(tab => {
            tab.classList.toggle("active", tab === button);
        });

        renderProducts();
    });
});

$$(".category-card").forEach(card => {
    card.addEventListener("click", () => {
        activeCategory = card.dataset.category || "all";

        $$(".filter-tab").forEach(tab => {
            tab.classList.toggle(
                "active",
                tab.dataset.category === activeCategory
            );
        });

        renderProducts();

        $("#products")?.scrollIntoView({
            behavior: "smooth"
        });
    });
});


/* ---------- WISHLIST ---------- */

function toggleWishlist(productId) {
    productId = Number(productId);

    const product = products.find(
        item => Number(item.id) === productId
    );

    if (!product) {
        console.error("Product not found:", productId);
        return;
    }

    const existingIndex = wishlist.findIndex(
        id => Number(id) === productId
    );

    if (existingIndex !== -1) {
        wishlist.splice(existingIndex, 1);
        toast("Removed from wishlist", "♡");
    } else {
        wishlist.push(productId);
        toast("Added to wishlist", "♥");
    }

    saveData("cartly_wishlist", wishlist);

    updateCounts();
    renderProducts();
    renderWishlist();
}

function renderWishlist() {
    const container = $("#accountWishlist");
    if (!container) return;

    const items = products.filter(product =>
        wishlist.includes(Number(product.id))
    );

    if (!items.length) {
        container.innerHTML = `
            <div class="empty-state">
                <span>♡</span>
                <h3>Your wishlist is empty</h3>
                <p>Save products you love and find them here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = items.map(product => `
        <div class="order-detail-item">

            <img
                src="${escapeHTML(product.image)}"
                alt="${escapeHTML(product.title)}">

            <div>
                <strong>${escapeHTML(product.title)}</strong>
                <small>${formatPrice(product.price)}</small>
            </div>

            <button
                type="button"
                class="small-action-btn"
                data-wish-cart="${product.id}">
                Add to Cart
            </button>

            <button
                type="button"
                class="remove-item"
                data-remove-wish="${product.id}">
                ×
            </button>

        </div>
    `).join("");
}

$("#accountWishlist")?.addEventListener("click", event => {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const addButton = target.closest("[data-wish-cart]");
    const removeButton = target.closest("[data-remove-wish]");

    if (addButton) {
        addToCart(Number(addButton.dataset.wishCart));
    }

    if (removeButton) {
        const productId = Number(removeButton.dataset.removeWish);

        wishlist = wishlist.filter(id => Number(id) !== productId);

        saveData("cartly_wishlist", wishlist);

        updateCounts();
        renderWishlist();
        renderProducts();

        toast("Removed from wishlist", "♡");
    }
});

/* ---------- CART ---------- */

function addToCart(productId) {
    productId = Number(productId);

    const product = products.find(
        item => Number(item.id) === productId
    );

    if (!product) return;

    const existing = cart.find(
        item => Number(item.id) === productId
    );

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id: productId,
            quantity: 1
        });
    }

    persistShoppingData();
    toast("Added to your cart", "🛍");
}

function changeQuantity(productId, amount) {
    productId = Number(productId);

    const item = cart.find(
        product => Number(product.id) === productId
    );

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(
            product => Number(product.id) !== productId
        );
    }

    persistShoppingData();
}

function removeFromCart(productId) {
    productId = Number(productId);

    cart = cart.filter(
        item => Number(item.id) !== productId
    );

    persistShoppingData();
    toast("Item removed from cart");
}

function getCartDetails() {
    return cart.map(item => {
        const product = products.find(
            p => Number(p.id) === Number(item.id)
        );

        return product
            ? { ...product, quantity: item.quantity }
            : null;
    }).filter(Boolean);
}

function calculateTotals() {
    const subtotal = getCartDetails().reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const tax = subtotal * 0.10;
    const shipping = subtotal === 0 || subtotal >= 100 ? 0 : 5;
    const total = subtotal + tax + shipping;

    return { subtotal, tax, shipping, total };
}

function updateCart() {
    const container = $("#cartItems");
    if (!container) return;

    const items = getCartDetails();

    if ($("#cartEmpty")) {
        $("#cartEmpty").hidden = items.length !== 0;
    }

    if ($("#cartSummary")) {
        $("#cartSummary").hidden = items.length === 0;
    }

    container.innerHTML = items.map(item => `
        <div class="cart-item">

            <img
                src="${escapeHTML(item.image)}"
                alt="${escapeHTML(item.title)}">

            <div>
                <h4>${escapeHTML(item.title)}</h4>
                <p>${formatPrice(item.price)}</p>

                <div class="quantity-control">
                    <button data-decrease="${item.id}">−</button>
                    <span>${item.quantity}</span>
                    <button data-increase="${item.id}">+</button>
                </div>
            </div>

            <button class="remove-item" data-remove-cart="${item.id}">
                ×
            </button>

        </div>
    `).join("");

    const totals = calculateTotals();

    if ($("#subtotal")) {
        $("#subtotal").textContent = formatPrice(totals.subtotal);
    }

    if ($("#tax")) {
        $("#tax").textContent = formatPrice(totals.tax);
    }

    if ($("#shipping")) {
        $("#shipping").textContent =
            totals.shipping === 0 && totals.subtotal > 0
                ? "FREE"
                : formatPrice(totals.shipping);
    }

    if ($("#total")) {
        $("#total").textContent = formatPrice(totals.total);
    }

    if ($("#shippingNote")) {
        $("#shippingNote").textContent =
            totals.subtotal >= 100
                ? "You've unlocked free shipping!"
                : `Add ${formatPrice(Math.max(0, 100 - totals.subtotal))} more for free shipping.`;
    }

    updateCounts();
}

$("#cartItems")?.addEventListener("click", event => {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const decrease = target.closest("[data-decrease]");
    const increase = target.closest("[data-increase]");
    const remove = target.closest("[data-remove-cart]");

    if (decrease) {
        changeQuantity(Number(decrease.dataset.decrease), -1);
    }

    if (increase) {
        changeQuantity(Number(increase.dataset.increase), 1);
    }

    if (remove) {
        removeFromCart(Number(remove.dataset.removeCart));
    }
});

/* ---------- CART DRAWER ---------- */

function openCart() {
    $("#cartDrawer")?.classList.add("open");
    $("#cartOverlay")?.classList.add("show");
    updateCart();
}

function closeCart() {
    $("#cartDrawer")?.classList.remove("open");
    $("#cartOverlay")?.classList.remove("show");
}

$("#cartBtn")?.addEventListener("click", openCart);
$("#closeCartBtn")?.addEventListener("click", closeCart);
$("#cartOverlay")?.addEventListener("click", closeCart);
$("#continueShoppingBtn")?.addEventListener("click", closeCart);

/* ---------- AUTHENTICATION ---------- */

function showAuth(mode = "login") {
    currentAuthMode = mode;
    updateAuthMode();
    openModal("authModal");
}

function updateAuthMode() {
    const isSignup = currentAuthMode === "signup";

    if ($("#authTitle")) {
        $("#authTitle").textContent = isSignup
            ? "Create Account"
            : "Welcome Back";
    }

    if ($("#authDescription")) {
        $("#authDescription").textContent = isSignup
            ? "Join Cartly and start exploring."
            : "Sign in to continue shopping.";
    }

    if ($("#nameGroup")) {
        $("#nameGroup").hidden = !isSignup;
    }

    if ($("#authName")) {
        $("#authName").required = isSignup;
    }

    $("#loginTab")?.classList.toggle("active", !isSignup);
    $("#signupTab")?.classList.toggle("active", isSignup);

    if ($("#authSubmitBtn")) {
        $("#authSubmitBtn").textContent = isSignup
            ? "Create Account"
            : "Sign In";
    }

    if ($("#authMessage")) {
        $("#authMessage").textContent = "";
    }
}

$("#accountBtn")?.addEventListener("click", () => {
    if (currentUser) {
        $("#accountDropdown")?.classList.toggle("show");
    } else {
        showAuth("login");
    }
});

$("#loginTab")?.addEventListener("click", () => {
    currentAuthMode = "login";
    updateAuthMode();
});

$("#signupTab")?.addEventListener("click", () => {
    currentAuthMode = "signup";
    updateAuthMode();
});

$("#closeAuthBtn")?.addEventListener("click", () => {
    closeModal("authModal");
});

$("#passwordToggle")?.addEventListener("click", () => {
    const input = $("#authPassword");
    if (!input) return;

    input.type = input.type === "password" ? "text" : "password";

    $("#passwordToggle").textContent =
        input.type === "password" ? "Show" : "Hide";
});

function updateUserUI() {
    const button = $("#accountBtn");

    if (button) {
        button.textContent = currentUser
            ? `Hi, ${currentUser.name.split(" ")[0]}`
            : "Login";
    }

    $("#accountDropdown")?.classList.remove("show");
}

$("#authForm")?.addEventListener("submit", event => {
    event.preventDefault();

    const name = $("#authName")?.value.trim() || "";
    const email = $("#authEmail")?.value.trim().toLowerCase() || "";
    const password = $("#authPassword")?.value || "";
    const message = $("#authMessage");

    if (password.length < 6) {
        if (message) {
            message.textContent =
                "Password must contain at least 6 characters.";
        }
        return;
    }

    const users = getData("cartly_users");

    if (currentAuthMode === "signup") {
        if (!name) {
            if (message) message.textContent = "Please enter your name.";
            return;
        }

        if (users.some(user => user.email === email)) {
            if (message) {
                message.textContent =
                    "An account with this email already exists.";
            }
            return;
        }

        users.push({ name, email, password });
        saveData("cartly_users", users);

        currentUser = { name, email };
        saveData("cartly_user", currentUser);

        closeModal("authModal");
        updateUserUI();
        toast(`Welcome to Cartly, ${name.split(" ")[0]}! 🎉`, "✨");

        return;
    }

    const matchedUser = users.find(
        user => user.email === email && user.password === password
    );

    if (!matchedUser) {
        if (message) message.textContent = "Invalid email or password.";
        return;
    }

    currentUser = {
        name: matchedUser.name,
        email: matchedUser.email
    };

    saveData("cartly_user", currentUser);

    closeModal("authModal");
    updateUserUI();

    toast(`Welcome back, ${currentUser.name.split(" ")[0]}! 👋`, "♥");
});

/* ---------- LOGOUT ---------- */

$("#logoutBtn")?.addEventListener("click", event => {
    event.preventDefault();

    currentUser = null;
    localStorage.removeItem("cartly_user");

    updateUserUI();
    toast("You have been logged out");
});

/* ---------- CHECKOUT ---------- */

function openCheckout() {
    if (!cart.length) {
        toast("Your cart is empty", "!");
        return;
    }

    if (!currentUser) {
        closeCart();
        showAuth("login");
        toast("Please sign in before checkout");
        return;
    }

    const totals = calculateTotals();

    if ($("#customerName")) {
        $("#customerName").value = currentUser.name;
    }

    if ($("#customerEmail")) {
        $("#customerEmail").value = currentUser.email;
    }

    if ($("#checkoutTotal")) {
        $("#checkoutTotal").textContent = formatPrice(totals.total);
    }

    closeCart();
    openModal("checkoutModal");
}

$("#checkoutBtn")?.addEventListener("click", openCheckout);

$("#closeCheckoutBtn")?.addEventListener("click", () => {
    closeModal("checkoutModal");
});

/* ---------- CASH ON DELIVERY ---------- */

$("#checkoutForm")?.addEventListener("submit", event => {
    event.preventDefault();

    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const customer = {
        name: $("#customerName")?.value.trim() || "",
        email: $("#customerEmail")?.value.trim() || "",
        phone: $("#customerPhone")?.value.trim() || "",
        address: $("#customerAddress")?.value.trim() || "",
        city: $("#customerCity")?.value.trim() || "",
        state: $("#customerState")?.value.trim() || "",
        zip: $("#customerZip")?.value.trim() || ""
    };

    if (
        !customer.name ||
        !customer.email ||
        !customer.phone ||
        !customer.address ||
        !customer.city ||
        !customer.state ||
        !customer.zip
    ) {
        if ($("#checkoutMessage")) {
            $("#checkoutMessage").textContent =
                "Please complete all delivery details.";
        }
        return;
    }

    pendingOrder = {
        customer,
        paymentMethod: "Cash on Delivery",
        items: getCartDetails(),
        totals: calculateTotals()
    };

    completeOrder();
});

/* ---------- COMPLETE ORDER ---------- */

function completeOrder() {
    if (!pendingOrder) return;

    const order = {
        id: "CR" + Date.now().toString().slice(-9),
        date: new Date().toISOString(),
        customer: pendingOrder.customer,
        items: pendingOrder.items,
        subtotal: pendingOrder.totals.subtotal,
        tax: pendingOrder.totals.tax,
        shipping: pendingOrder.totals.shipping,
        total: pendingOrder.totals.total,
        paymentMethod: pendingOrder.paymentMethod,
        status: "Confirmed"
    };

    orders.unshift(order);
    saveData("cartly_orders", orders);

    cart = [];
    persistShoppingData();

    pendingOrder = null;

    if ($("#successOrderId")) {
        $("#successOrderId").textContent = order.id;
    }

    if ($("#successOrderTotal")) {
        $("#successOrderTotal").textContent = formatPrice(order.total);
    }

    closeModal("checkoutModal");
    openModal("successModal");

    renderOrders();
}

$("#viewOrderBtn")?.addEventListener("click", () => {
    closeModal("successModal");
    openAccount("orders");
});

$("#continueAfterOrderBtn")?.addEventListener("click", () => {
    closeModal("successModal");
});

/* ---------- ORDER HISTORY ---------- */

function renderOrders() {
    const container = $("#orderHistory");
    if (!container) return;

    if (!orders.length) {
        container.innerHTML = `
            <div class="empty-state">
                <span>📦</span>
                <h3>No orders yet</h3>
                <p>Your orders will appear here after checkout.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = orders.map(order => `
        <div class="order-card">

            <div class="order-card-header">
                <strong>Order #${escapeHTML(order.id)}</strong>
                <span class="order-status">${escapeHTML(order.status)}</span>
            </div>

            <p>
                ${new Date(order.date).toLocaleDateString()} ·
                ${order.items.length} product(s) ·
                ${escapeHTML(order.paymentMethod)}
            </p>

            <div class="order-card-footer">
                <strong>${formatPrice(order.total)}</strong>

                <button
                    class="small-action-btn"
                    data-order-details="${escapeHTML(order.id)}">
                    View Details
                </button>
            </div>

            ${order.status === "Confirmed" ? `
                <button
                    class="small-action-btn"
                    data-cancel-order="${escapeHTML(order.id)}">
                    Cancel Order
                </button>
            ` : ""}

        </div>
    `).join("");
}

$("#orderHistory")?.addEventListener("click", event => {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const details = target.closest("[data-order-details]");
    const cancel = target.closest("[data-cancel-order]");

    if (details) {
        showOrderDetails(details.dataset.orderDetails);
    }

    if (cancel) {
        const order = orders.find(
            item => item.id === cancel.dataset.cancelOrder
        );

        if (order && order.status === "Confirmed") {
            if (confirm("Are you sure you want to cancel this demo order?")) {
                order.status = "Cancelled";
                saveData("cartly_orders", orders);
                renderOrders();
                toast("Order cancelled");
            }
        }
    }
});

/* ---------- ORDER DETAILS ---------- */

function showOrderDetails(orderId) {
    const order = orders.find(item => item.id === orderId);
    if (!order) return;

    const container = $("#orderDetailsContent");
    if (!container) return;

    container.innerHTML = `
        <h3>Order #${escapeHTML(order.id)}</h3>

        <p class="demo-note">
            ${new Date(order.date).toLocaleString()}
        </p>

        ${order.items.map(item => `
            <div class="order-detail-item">

                <img src="${escapeHTML(item.image)}" alt="">

                <div>
                    <strong>${escapeHTML(item.title)}</strong>
                    <small>Quantity: ${item.quantity}</small>
                </div>

                <strong>
                    ${formatPrice(item.price * item.quantity)}
                </strong>

            </div>
        `).join("")}

        <div class="summary-line">
            <span>Subtotal</span>
            <strong>${formatPrice(order.subtotal)}</strong>
        </div>

        <div class="summary-line">
            <span>Tax</span>
            <strong>${formatPrice(order.tax)}</strong>
        </div>

        <div class="summary-line">
            <span>Shipping</span>
            <strong>
                ${order.shipping === 0 ? "FREE" : formatPrice(order.shipping)}
            </strong>
        </div>

        <div class="summary-line summary-total">
            <span>Total</span>
            <strong>${formatPrice(order.total)}</strong>
        </div>

        <p class="demo-note">
            Payment: ${escapeHTML(order.paymentMethod)} ·
            Status: ${escapeHTML(order.status)}
        </p>

        <button class="primary-btn full-btn" id="printReceiptBtn">
            Print Receipt
        </button>
    `;

    openModal("orderDetailsModal");

    $("#printReceiptBtn")?.addEventListener("click", () => {
        window.print();
    });
}

$("#closeOrderDetailsBtn")?.addEventListener("click", () => {
    closeModal("orderDetailsModal");
});

/* ---------- ACCOUNT ---------- */

function openAccount(tab = "profile") {
    if (!currentUser && tab !== "wishlist") {
        showAuth("login");
        return;
    }

    if ($("#accountModalTitle")) {
        $("#accountModalTitle").textContent =
            tab === "wishlist" ? "My Wishlist" : "My Account";
    }

    if ($("#accountModalDescription")) {
        $("#accountModalDescription").textContent =
            tab === "wishlist"
                ? "Your favourite finds, saved in one place."
                : "Manage your profile, orders and wishlist.";
    }

    openModal("accountModal");
    switchAccountTab(tab);
}

function switchAccountTab(tab) {
    $$("[data-account-tab]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.accountTab === tab
        );
    });

    if ($("#profileSection")) {
        $("#profileSection").hidden = tab !== "profile";
    }

    if ($("#ordersSection")) {
        $("#ordersSection").hidden = tab !== "orders";
    }

    if ($("#accountWishlistSection")) {
        $("#accountWishlistSection").hidden = tab !== "wishlist";
    }

    if (tab === "profile") {
        if ($("#profileName")) {
            $("#profileName").value = currentUser?.name || "";
        }

        if ($("#profileEmail")) {
            $("#profileEmail").value = currentUser?.email || "";
        }

        if ($("#profileAvatar")) {
            $("#profileAvatar").textContent =
                (currentUser?.name || "C").charAt(0).toUpperCase();
        }
    }

    if (tab === "orders") renderOrders();
    if (tab === "wishlist") renderWishlist();
}

$$("[data-account-tab]").forEach(button => {
    button.addEventListener("click", () => {
        switchAccountTab(button.dataset.accountTab);
    });
});

$("#profileLink")?.addEventListener("click", event => {
    event.preventDefault();
    openAccount("profile");
});

$("#ordersLink")?.addEventListener("click", event => {
    event.preventDefault();
    openAccount("orders");
});

$("#footerProfileLink")?.addEventListener("click", event => {
    event.preventDefault();
    openAccount("profile");
});

$("#footerOrdersLink")?.addEventListener("click", event => {
    event.preventDefault();
    openAccount("orders");
});

$("#footerWishlistLink")?.addEventListener("click", event => {
    event.preventDefault();
    openAccount("wishlist");
});

$("#wishlistBtn")?.addEventListener("click", event => {
    event.preventDefault();
    renderWishlist();
    openAccount("wishlist");
});

$("#closeAccountBtn")?.addEventListener("click", () => {
    closeModal("accountModal");
});

/* ---------- PROFILE ---------- */

$("#profileForm")?.addEventListener("submit", event => {
    event.preventDefault();

    if (!currentUser) return;

    const name = $("#profileName").value.trim();

    if (!name) {
        $("#profileMessage").textContent = "Name cannot be empty.";
        return;
    }

    currentUser.name = name;
    saveData("cartly_user", currentUser);

    const users = getData("cartly_users");
    const user = users.find(
        item => item.email === currentUser.email
    );

    if (user) {
        user.name = name;
        saveData("cartly_users", users);
    }

    updateUserUI();

    $("#profileMessage").textContent =
        "Profile updated successfully!";

    $("#profileMessage").classList.add("success");

    if ($("#profileAvatar")) {
        $("#profileAvatar").textContent =
            name.charAt(0).toUpperCase();
    }

    toast("Profile updated");
});

/* ---------- THEME SWITCH ---------- */

function applyTheme(theme) {
    document.body.classList.toggle(
        "dark-theme",
        theme === "dark"
    );

    document.documentElement.dataset.theme = theme;

    if ($("#themeToggle")) {
        $("#themeToggle").textContent =
            theme === "dark" ? "☀" : "☾";
    }

    localStorage.setItem("cartly_theme", theme);
}

$("#themeToggle")?.addEventListener("click", () => {
    const nextTheme = document.body.classList.contains("dark-theme")
        ? "light"
        : "dark";

    applyTheme(nextTheme);
});

/* ---------- MOBILE NAVIGATION ---------- */

$("#menuToggle")?.addEventListener("click", () => {
    $("#navLinks")?.classList.toggle("open");
});

$$(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        $("#navLinks")?.classList.remove("open");
    });
});

/* ---------- CLOSE DROPDOWNS ---------- */

document.addEventListener("click", event => {
    const accountArea = $(".account-area");

    if (accountArea && !accountArea.contains(event.target)) {
        $("#accountDropdown")?.classList.remove("show");
    }
});

/* ---------- MODAL BACKDROP ---------- */

$$(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", event => {
        if (event.target === overlay) {
            overlay.classList.remove("show");
        }
    });
});

/* ---------- INITIALIZATION ---------- */

function initializeCartly() {
    applyTheme(localStorage.getItem("cartly_theme") || "light");

    updateUserUI();
    updateCounts();
    updateCart();

    loadProducts();
}

initializeCartly();
