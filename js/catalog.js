let allProducts = [];
let _productRegistry = {}; // id → Product, for lookup from any rendered card
let activeCategory = "";

const CATEGORY_LABELS = {
  electronics: "Электроника",
  jewelery: "Ювелирные украшения",
  "men's clothing": "Мужская одежда",
  "women's clothing": "Женская одежда",
  "mens-shirts": "Мужские рубашки",
  "womens-dresses": "Женские платья",
  tops: "Топы",
  sunglasses: "Солнечные очки",
  "womens-bags": "Женские сумки",
  watches: "Часы",
  "womens-jewellery": "Женские украшения",
};
function getCategoryLabel(cat) {
  return CATEGORY_LABELS[cat] || cat;
}

function getCartIds() {
  const raw = localStorage.getItem("cart");
  if (!raw) return new Set();
  try {
    return new Set(JSON.parse(raw).map((i) => String(i.product.id)));
  } catch {
    return new Set();
  }
}

function renderStars(rate, count) {
  const filled = Math.round(rate);
  const empty = 5 - filled;
  return `<div class="product-rating">
    <span class="product-stars"><span class="stars-filled">${"★".repeat(filled)}</span><span class="stars-empty">${"☆".repeat(empty)}</span></span>
    <span class="product-rating-count">(${count})</span>
  </div>`;
}

function renderProductCard(product, index) {
  const inCart = getCartIds().has(String(product.id));
  const short =
    product.title.length > 52
      ? product.title.slice(0, 52) + "…"
      : product.title;
  const stars = product.rating
    ? renderStars(product.rating.rate, product.rating.count)
    : "";
  const outOfStock = product.stock <= 0;
  const discounted = product.discount && product.discount > 0;
  const discountedPrice =
    typeof product.getDiscountedPrice === "function"
      ? product.getDiscountedPrice()
      : product.price;
  const priceHtml = discounted
    ? `<div class="price-block">
        <span class="price-original">$${product.price.toFixed(2)}</span>
        <span class="price-discounted">$${discountedPrice.toFixed(2)}</span>
        <span class="discount-badge">-${product.discount}%</span>
      </div>`
    : `<p class="product-card__price">$${product.price.toFixed(2)}</p>`;
  return `
    <article class="product-card${inCart ? " card-in-cart" : ""}${outOfStock ? " product-sold-out" : ""}" style="animation-delay:${index * 0.05}s" data-product-id="${product.id}">
      <a href="product.html?id=${product.id}" class="product-card__img-wrap">
        <img src="${product.image}" alt="${product.title}" class="product-card__img" loading="lazy">
      </a>
      <div class="product-card__body">
        <span class="product-card__cat">${getCategoryLabel(product.category)}</span>
        <h3 class="product-card__title">${short}</h3>
        ${stars}
        <div class="card-price-wrap" data-base="${discountedPrice}" data-orig="${product.price}">
          ${priceHtml}
          <p class="card-price-breakdown"></p>
        </div>
        <div class="card-qty-control">
          <button class="card-qty-btn card-qty-minus">−</button>
          <input class="card-qty-input" type="number" value="1" min="1" max="${Math.max(1, product.stock)}">
          <button class="card-qty-btn card-qty-plus">+</button>
        </div>
        <div class="card-stock">${outOfStock ? '<span class="stock-sold">Товар закончился</span>' : `Осталось: ${product.stock}`}</div>
        <div class="card-actions-row">
          <a href="product.html?id=${product.id}" class="btn btn--outline btn--sm">Подробнее</a>
          <button class="btn btn--primary btn--sm card-add-btn" data-id="${product.id}" ${outOfStock ? "disabled" : ""}>${outOfStock ? "Нет в наличии" : "В корзину"}</button>
        </div>
      </div>
    </article>`;
}

function renderSkeletons(grid) {
  grid.innerHTML = Array(8)
    .fill(
      `
    <div class="skeleton-card">
      <div class="skeleton-img"></div>
      <div class="skeleton-card__body">
        <div class="skeleton-title"></div>
        <div class="skeleton-price"></div>
        <div class="skeleton-btn"></div>
      </div>
    </div>`,
    )
    .join("");
}

function updateCardPrice(card) {
  const wrap = card.querySelector(".card-price-wrap");
  if (!wrap) return;
  const base = parseFloat(wrap.dataset.base); // цена со скидкой за шт.
  const orig = parseFloat(wrap.dataset.orig || wrap.dataset.base); // цена без скидки за шт.
  const qty = parseInt(card.querySelector(".card-qty-input")?.value || "1");
  const breakdownEl = wrap.querySelector(".card-price-breakdown");

  const block = wrap.querySelector(".price-block"); // скидочная карточка
  const plain = wrap.querySelector(".product-card__price"); // обычная карточка

  if (block) {
    const discEl = block.querySelector(".price-discounted");
    const origEl = block.querySelector(".price-original");
    if (discEl) discEl.textContent = `$${(base * qty).toFixed(2)}`;
    if (origEl) origEl.textContent = `$${(orig * qty).toFixed(2)}`;
    if (breakdownEl)
      breakdownEl.textContent = qty > 1 ? `$${base.toFixed(2)} × ${qty}` : "";
  } else if (plain) {
    if (qty > 1) {
      plain.textContent = `$${(base * qty).toFixed(2)}`;
      if (breakdownEl) breakdownEl.textContent = `$${base.toFixed(2)} × ${qty}`;
    } else {
      plain.textContent = `$${base.toFixed(2)}`;
      if (breakdownEl) breakdownEl.textContent = "";
    }
  }

  if (qty > 1) {
    wrap.classList.add("price-flash");
    setTimeout(() => wrap.classList.remove("price-flash"), 400);
  }
}

function renderCards() {
  const grid = document.getElementById("product-grid");
  const query = (document.getElementById("search-input")?.value || "")
    .toLowerCase()
    .trim();
  const sort = document.getElementById("sort-select")?.value || "default";

  let list = allProducts.filter((p) => {
    if (activeCategory && p.category !== activeCategory) return false;
    return p.title.toLowerCase().includes(query);
  });

  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
  else if (sort === "name-asc")
    list.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort === "name-desc")
    list.sort((a, b) => b.title.localeCompare(a.title));

  if (!list.length) {
    grid.innerHTML = '<p class="empty-state">Ничего не найдено</p>';
    return;
  }

  grid.innerHTML = list.map((p, i) => renderProductCard(p, i)).join("");
}

function addProductFromCard(product, qty, btn) {
  if (!getCurrentUser()) {
    sessionStorage.setItem("returnUrl", window.location.href);
    window.location.href = "auth.html";
    return;
  }
  const cart = new Cart();
  cart.loadFromStorage();
  const ok = cart.addProductQty(product, qty);
  if (!ok) {
    alert("Нельзя добавить больше, чем есть в наличии");
    return;
  }
  updateCartIcon();

  const orig = btn.textContent;
  btn.textContent = "✓ Добавлено";
  btn.disabled = true;
  const card = btn.closest(".product-card");
  if (card) card.classList.add("card-in-cart");
  setTimeout(() => {
    btn.textContent = orig;
    btn.disabled = false;
  }, 1200);
}

async function renderCatalog() {
  const grid = document.getElementById("product-grid");
  renderSkeletons(grid);
  activeCategory = "";
  try {
    const products = await getAllProducts();
    allProducts = products;
    products.forEach((p) => {
      _productRegistry[String(p.id)] = p;
    });
    if (!products.length) {
      grid.innerHTML = '<p class="empty-state">Товары не найдены</p>';
      return;
    }
    populateCategoryFilter();
    renderCards();
  } catch {
    grid.innerHTML =
      '<p class="error-state">Ошибка загрузки. Проверьте соединение и обновите страницу.</p>';
  }
}

function populateCategoryFilter() {
  const container = document.getElementById("category-filters");
  if (!container) return;
  const cats = [...new Set(allProducts.map((p) => p.category))].sort();
  container.innerHTML =
    `<button class="filter-btn filter-btn--active" data-cat="">Все</button>` +
    cats
      .map(
        (c) =>
          `<button class="filter-btn" data-cat="${c}">${getCategoryLabel(c)}</button>`,
      )
      .join("");
  container.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    container
      .querySelectorAll(".filter-btn")
      .forEach((b) => b.classList.remove("filter-btn--active"));
    btn.classList.add("filter-btn--active");
    activeCategory = btn.dataset.cat || "";
    renderCards();
  });
}

function renderRecentlyViewed() {
  const raw = localStorage.getItem("recentlyViewed");
  if (!raw) return;
  let ids;
  try {
    ids = JSON.parse(raw);
  } catch {
    return;
  }
  if (!ids.length) return;

  const section = document.getElementById("recently-viewed-section");
  if (!section) return;

  Promise.all(ids.map((id) => getProductById(id).catch(() => null))).then(
    (products) => {
      const valid = products.filter(Boolean);
      if (!valid.length) return;
      valid.forEach((p) => {
        _productRegistry[String(p.id)] = p;
      });
      section.innerHTML = `
        <h2 class="section-title">Недавно просмотренные</h2>
        <div class="recent-scroll">
          ${valid.map((p, i) => renderProductCard(p, i)).join("")}
        </div>`;
    },
  );
}

function setupBackToTop() {
  const btn = document.getElementById("back-to-top");
  if (!btn) return;
  window.addEventListener("scroll", () => {
    btn.classList.toggle("visible", window.scrollY > 300);
  });
  btn.addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: "smooth" }),
  );
}

document.addEventListener("DOMContentLoaded", () => {
  renderCatalog();
  renderRecentlyViewed();
  setupBackToTop();

  const searchInput = document.getElementById("search-input");
  const sortSelect = document.getElementById("sort-select");
  if (searchInput) searchInput.addEventListener("input", renderCards);
  if (sortSelect) sortSelect.addEventListener("change", renderCards);

  // Update price on manual qty input
  document.addEventListener("input", (e) => {
    if (!e.target.classList.contains("card-qty-input")) return;
    const card = e.target.closest(".product-card");
    if (card) updateCardPrice(card);
  });

  // Event delegation for qty controls and add-to-cart (covers grid + recently viewed)
  document.addEventListener("click", (e) => {
    const card = e.target.closest(".product-card");
    if (!card) return;

    if (e.target.closest(".card-qty-minus")) {
      const input = card.querySelector(".card-qty-input");
      input.value = Math.max(1, parseInt(input.value) - 1);
      updateCardPrice(card);
      return;
    }

    if (e.target.closest(".card-qty-plus")) {
      const input = card.querySelector(".card-qty-input");
      const max = parseInt(input.getAttribute("max") || "99");
      input.value = Math.min(max, parseInt(input.value) + 1);
      updateCardPrice(card);
      return;
    }

    const addBtn = e.target.closest(".card-add-btn");
    if (addBtn) {
      e.preventDefault();
      const id = addBtn.dataset.id;
      const product = _productRegistry[String(id)];
      if (!product) return;
      const input = card.querySelector(".card-qty-input");
      const qty = Math.max(1, parseInt(input.value) || 1);
      addProductFromCard(product, qty, addBtn);
    }
  });
});
