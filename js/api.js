async function getProducts() {
  const res = await fetch("https://fakestoreapi.com/products");
  const data = await res.json();
  const stocks = _loadMap("productStocks");
  const discounts = _loadMap("productDiscounts");
  return data.map(
    (p) =>
      new Product(
        p.id,
        p.title,
        p.price,
        p.description,
        p.image,
        p.category,
        p.rating || null,
        stocks[String(p.id)] ?? Math.floor(Math.random() * 101),
        discounts[String(p.id)] ??
          _maybeAssignDiscount(String(p.id), discounts),
      ),
  );
}

async function getProductById(id) {
  const sid = String(id);
  if (sid.startsWith("dj-")) {
    const djId = sid.slice(3);
    const res = await fetch(`https://dummyjson.com/products/${djId}`);
    const p = await res.json();
    const stocks = _loadMap("productStocks");
    const discounts = _loadMap("productDiscounts");
    return normalizeDjProduct(p, stocks, discounts);
  }
  const res = await fetch(`https://fakestoreapi.com/products/${id}`);
  const p = await res.json();
  const stocks = _loadMap("productStocks");
  const discounts = _loadMap("productDiscounts");
  return new Product(
    p.id,
    p.title,
    p.price,
    p.description,
    p.image,
    p.category,
    p.rating || null,
    stocks[String(p.id)] ?? Math.floor(Math.random() * 101),
    discounts[String(p.id)] ?? _maybeAssignDiscount(String(p.id), discounts),
  );
}

async function getCategories() {
  const res = await fetch("https://fakestoreapi.com/products/categories");
  return res.json();
}

async function getProductsByCategory(category) {
  const res = await fetch(
    `https://fakestoreapi.com/products/category/${encodeURIComponent(category)}`,
  );
  const data = await res.json();
  const stocks = _loadMap("productStocks");
  const discounts = _loadMap("productDiscounts");
  return data.map(
    (p) =>
      new Product(
        p.id,
        p.title,
        p.price,
        p.description,
        p.image,
        p.category,
        p.rating || null,
        stocks[String(p.id)] ?? Math.floor(Math.random() * 101),
        discounts[String(p.id)] ??
          _maybeAssignDiscount(String(p.id), discounts),
      ),
  );
}

/* ---- DummyJSON support ---- */

const _DJ_CATEGORIES = [
  "mens-shirts",
  "womens-dresses",
  "tops",
  "sunglasses",
  "womens-bags",
  "mens-watches",
  "womens-watches",
  "womens-jewellery",
];

function normalizeDjProduct(p) {
  let cat = p.category;
  if (cat === "mens-watches" || cat === "womens-watches") cat = "watches";
  const stocks = _loadMap("productStocks");
  const discounts = _loadMap("productDiscounts");
  const id = `dj-${p.id}`;
  return new Product(
    id,
    p.title,
    Number(p.price),
    p.description || "",
    p.thumbnail || (p.images && p.images[0]) || "",
    cat,
    { rate: parseFloat(p.rating) || 0, count: p.stock || 50 },
    stocks[String(id)] ?? p.stock ?? Math.floor(Math.random() * 101),
    discounts[String(id)] ?? _maybeAssignDiscount(String(id), discounts),
  );
}

async function _fetchDjCategory(cat) {
  const res = await fetch(
    `https://dummyjson.com/products/category/${cat}?limit=100`,
  );
  const data = await res.json();
  return (data.products || []).map(normalizeDjProduct);
}

async function getAllProducts() {
  const tasks = [
    fetch("https://fakestoreapi.com/products")
      .then((r) => r.json())
      .then((data) => {
        const stocks = _loadMap("productStocks");
        const discounts = _loadMap("productDiscounts");
        return data.map(
          (p) =>
            new Product(
              p.id,
              p.title,
              p.price,
              p.description,
              p.image,
              p.category,
              p.rating || null,
              stocks[String(p.id)] ?? Math.floor(Math.random() * 101),
              discounts[String(p.id)] ??
                _maybeAssignDiscount(String(p.id), discounts),
            ),
        );
      }),
    ..._DJ_CATEGORIES.map(_fetchDjCategory),
  ];
  const results = await Promise.allSettled(tasks);
  return results
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value);
}

/* ---- Stock & discount helpers (persisted in localStorage) ---- */
function _loadMap(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

function _saveMap(key, map) {
  try {
    localStorage.setItem(key, JSON.stringify(map));
  } catch {}
}

function _maybeAssignDiscount(id, discountsMap) {
  // Assign discount to ~30% of items randomly between 1 and 40
  if (discountsMap && discountsMap[String(id)] !== undefined)
    return discountsMap[String(id)];
  if (Math.random() < 0.3) {
    const v = Math.floor(Math.random() * 40) + 1;
    const d = _loadMap("productDiscounts");
    d[String(id)] = v;
    _saveMap("productDiscounts", d);
    return v;
  }
  return 0;
}

function getStockFor(id) {
  const m = _loadMap("productStocks");
  return m && m[String(id)] !== undefined ? m[String(id)] : null;
}

function setStockFor(id, newStock) {
  const m = _loadMap("productStocks");
  m[String(id)] = Number(newStock);
  _saveMap("productStocks", m);
}

function getDiscountFor(id) {
  const m = _loadMap("productDiscounts");
  return m && m[String(id)] !== undefined ? m[String(id)] : 0;
}
