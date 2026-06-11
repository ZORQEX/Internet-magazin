let selectedIds = null;

function getCart() {
  const cart = new Cart();
  cart.loadFromStorage();
  return cart;
}

function updateCartCount() {
  updateCartIcon();
}

function calculateTotal() {
  const cart = getCart();
  const el = document.getElementById("cart-total");
  if (el) el.textContent = `$${cart.getTotal().toFixed(2)}`;
  const selEl = document.getElementById("cart-selected-total");
  if (selEl) selEl.textContent = `$${getSelectedTotal(cart).toFixed(2)}`;
  const selCount = document.getElementById("cart-selected-count");
  if (selCount) selCount.textContent = selectedIds ? selectedIds.size : 0;
}

function getSelectedTotal(cart) {
  if (!selectedIds) return 0;
  return cart.items
    .filter((i) => selectedIds.has(String(i.product.id)))
    .reduce((sum, i) => sum + i.getTotalPrice(), 0);
}

function renderCartItem(item, isSelected) {
  return `
    <div class="cart-item${isSelected ? " selected" : ""}" data-id="${item.product.id}">
      <label class="cart-checkbox-wrap" title="Выбрать">
        <input type="checkbox" class="cart-checkbox" data-id="${item.product.id}" ${isSelected ? "checked" : ""}>
        <span class="cart-checkbox-custom"></span>
      </label>
      <img src="${item.product.image}" alt="${item.product.title}" class="cart-item__img">
      <div class="cart-item__info">
        <p class="cart-item__title">${item.product.title}</p>
        ${(() => {
          const p = item.product;
          const disc =
            typeof p.getDiscountedPrice === "function"
              ? p.getDiscountedPrice()
              : p.price;
          const hasDiscount = p.discount && p.discount > 0;
          return hasDiscount
            ? `<div class="price-block cart-item__unit">
                <span class="price-original">$${p.price.toFixed(2)}</span>
                <span class="price-discounted">$${disc.toFixed(2)}</span>
                <span class="discount-badge">-${p.discount}%</span>
                <span class="cart-unit-note">/ шт.</span>
              </div>`
            : `<p class="cart-item__unit">$${disc.toFixed(2)} за шт.</p>`;
        })()}
      </div>
        <div class="cart-item__qty quantity-control">
        <button class="qty-btn" onclick="changeQty('${item.product.id}', -1)" ${item.quantity === 1 ? "disabled" : ""}>−</button>
        <span class="qty-val">${item.quantity}</span>
        <button class="qty-btn" onclick="changeQty('${item.product.id}', 1)">+</button>
      </div>
      <p class="cart-item__total">$${item.getTotalPrice().toFixed(2)}</p>
      <button class="btn btn--danger btn--sm" onclick="removeFromCart('${item.product.id}')" title="Удалить">✕</button>
    </div>`;
}

function renderCart() {
  const container = document.getElementById("cart-content");
  const cart = getCart();

  updateCartCount();

  if (!cart.items.length) {
    selectedIds = null;
    container.innerHTML = `
      <div class="empty-cart">
        <span class="empty-cart__emoji">🛒</span>
        <p class="empty-state">Ваша корзина пуста</p>
        <a href="index.html" class="btn btn--primary">Перейти в каталог</a>
      </div>`;
    return;
  }

  // Init selectedIds: first call → select all; subsequent → preserve, drop removed
  if (selectedIds === null) {
    selectedIds = new Set(cart.items.map((i) => String(i.product.id)));
  } else {
    const cartIds = new Set(cart.items.map((i) => String(i.product.id)));
    for (const id of [...selectedIds]) {
      if (!cartIds.has(id)) selectedIds.delete(id);
    }
  }

  const allSelected = selectedIds.size === cart.items.length;

  container.innerHTML = `
    <div class="cart-controls">
      <button class="btn btn--outline btn--sm" id="toggle-select-all">
        ${allSelected ? "Снять все" : "Выбрать все"}
      </button>
    </div>
    <div class="cart-list">
      ${cart.items.map((item) => renderCartItem(item, selectedIds.has(String(item.product.id)))).join("")}
    </div>
    <div class="cart-summary">
      <div class="cart-totals">
        <p class="cart-totals__selected">Выбрано: <span id="cart-selected-count">${selectedIds.size}</span> шт. на <span id="cart-selected-total">$${getSelectedTotal(cart).toFixed(2)}</span></p>
        <p class="cart-summary__total">Всего в корзине: <span id="cart-total">$${cart.getTotal().toFixed(2)}</span></p>
      </div>
      <div class="cart-summary__actions">
        <a href="index.html" class="btn btn--outline">В каталог</a>
        <button class="btn btn--primary btn--lg" id="checkout-btn">Оформить заказ</button>
      </div>
    </div>`;
}

function removeFromCart(productId) {
  const cart = getCart();
  cart.removeProduct(productId);
  renderCart();
}

function changeQty(productId, delta) {
  const cart = getCart();
  const item = cart.items.find(
    (i) => String(i.product.id) === String(productId),
  );
  if (!item) return;
  if (delta > 0) {
    const max =
      typeof item.product.stock === "number"
        ? item.product.stock
        : Number(item.product.stock) || 0;
    if (item.quantity + delta > max) {
      item.quantity = max;
      alert("Нельзя добавить больше, чем есть в наличии");
    } else {
      item.quantity += delta;
    }
  } else {
    item.quantity += delta;
  }
  if (item.quantity <= 0) {
    cart.removeProduct(productId);
  } else {
    cart.saveToStorage();
  }
  renderCart();
}

function checkout() {
  const cart = getCart();
  cart.clear();
  alert("Заказ оформлен!");
  renderCart();
}

document.addEventListener("DOMContentLoaded", () => {
  renderCart();

  const container = document.getElementById("cart-content");
  if (!container) return;

  container.addEventListener("change", (e) => {
    if (!e.target.classList.contains("cart-checkbox")) return;
    const id = e.target.dataset.id;
    if (e.target.checked) selectedIds.add(id);
    else selectedIds.delete(id);
    e.target
      .closest(".cart-item")
      .classList.toggle("selected", e.target.checked);
    calculateTotal();
    const cart = getCart();
    const btn = document.getElementById("toggle-select-all");
    if (btn)
      btn.textContent =
        selectedIds.size === cart.items.length ? "Снять все" : "Выбрать все";
  });

  container.addEventListener("click", (e) => {
    if (e.target.id === "toggle-select-all") {
      const cart = getCart();
      if (selectedIds.size === cart.items.length) {
        selectedIds.clear();
      } else {
        cart.items.forEach((i) => selectedIds.add(String(i.product.id)));
      }
      renderCart();
      return;
    }

    if (e.target.id === "checkout-btn") {
      if (typeof openCheckoutModal === "function") openCheckoutModal();
      else checkout();
    }
  });
});
