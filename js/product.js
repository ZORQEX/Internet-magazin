function addToCart(product) {
  if (!getCurrentUser()) {
    sessionStorage.setItem("returnUrl", window.location.href);
    window.location.href = "auth.html";
    return;
  }

  const cart = new Cart();
  cart.loadFromStorage();
  const ok = cart.addProductQty(product, 1);
  if (!ok) {
    alert("Недостаточно товара в наличии");
    return;
  }
  updateCartIcon();

  const btn = document.getElementById("add-to-cart-btn");
  if (btn) {
    const original = btn.textContent;
    btn.textContent = "Добавлено ✓";
    btn.classList.add("btn--success");
    btn.disabled = true;
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove("btn--success");
      btn.disabled = false;
    }, 1500);
  }
}

function showNotFound(container) {
  container.innerHTML = `
    <div class="not-found">
      <div class="not-found__emoji">🔍</div>
      <div class="not-found__code">404</div>
      <p class="not-found__msg">Товар не найден</p>
      <p class="not-found__sub">Возможно, товар был удалён или ссылка устарела</p>
      <a href="index.html" class="btn btn--primary btn--lg">← В каталог</a>
    </div>`;
}

async function renderProduct() {
  const container = document.getElementById("product-detail");
  const id = new URLSearchParams(window.location.search).get("id");

  if (!id) {
    showNotFound(container);
    return;
  }

  container.innerHTML =
    '<div class="loading"><span class="spinner"></span>Загрузка…</div>';

  try {
    const product = await getProductById(id);

    if (!product || !product.id) {
      showNotFound(container);
      return;
    }

    // Save to recently viewed
    try {
      const rv = JSON.parse(localStorage.getItem("recentlyViewed") || "[]");
      const updated = [
        product.id,
        ...rv.filter((id) => id !== product.id),
      ].slice(0, 5);
      localStorage.setItem("recentlyViewed", JSON.stringify(updated));
    } catch {}

    document.title = `ShopWave — ${product.title}`;

    const starsHtml = product.rating
      ? `
      <div class="product-rating product-rating--lg">
        <span class="product-stars">
          <span class="stars-filled">${"★".repeat(Math.round(product.rating.rate))}</span><span class="stars-empty">${"☆".repeat(5 - Math.round(product.rating.rate))}</span>
        </span>
        <span class="product-rating-count">${product.rating.count} отзывов</span>
      </div>`
      : "";

    const discounted = product.discount && product.discount > 0;
    const discountedPrice =
      typeof product.getDiscountedPrice === "function"
        ? product.getDiscountedPrice()
        : product.price;
    container.innerHTML = `
      <div class="product-detail__inner">
        <div class="product-detail__img-wrap">
          <img src="${product.image}" alt="${product.title}" class="product-detail__img">
        </div>
        <div class="product-detail__info">
          <span class="product-card__cat">${product.category}</span>
          <h1 class="product-detail__title">${product.title}</h1>
          ${starsHtml}
          ${
            discounted
              ? `<div class="price-block">
                  <span class="price-original">$${product.price.toFixed(2)}</span>
                  <span class="price-discounted">$${discountedPrice.toFixed(2)}</span>
                  <span class="discount-badge">-${product.discount}%</span>
                </div>`
              : `<p class="product-detail__price">$${product.price.toFixed(2)}</p>`
          }
          <p class="product-detail__stock">${product.stock <= 0 ? '<span class="stock-sold">Товар закончился</span>' : `Осталось: ${product.stock}`}</p>
          <p class="product-detail__desc">${product.description}</p>
          <div class="product-detail__actions">
            <button id="add-to-cart-btn" class="btn btn--primary btn--lg" ${product.stock <= 0 ? "disabled" : ""}>${product.stock <= 0 ? "Нет в наличии" : "Добавить в корзину"}</button>
            <a href="cart.html" class="btn btn--outline btn--lg">В корзину</a>
            <a href="index.html" class="btn btn--outline btn--lg">В каталог</a>
          </div>
        </div>
      </div>`;

    const btn = document.getElementById("add-to-cart-btn");
    btn.addEventListener("click", () => addToCart(product));

    try {
      const cartIds = new Set(
        JSON.parse(localStorage.getItem("cart") || "[]").map(
          (i) => i.product.id,
        ),
      );
      if (cartIds.has(product.id)) {
        btn.textContent = "✓ Уже в корзине";
        btn.classList.add("btn-in-cart");
        btn.disabled = true;
      }
    } catch {
      /* ignore cart read errors */
    }
  } catch {
    showNotFound(container);
  }
}

document.addEventListener("DOMContentLoaded", renderProduct);
