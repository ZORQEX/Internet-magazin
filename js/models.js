class User {
  constructor(name, email, password) {
    this.name = name;
    this.email = email;
    this.password = password;
  }

  checkPassword(password) {
    return this.password === password;
  }
}

class Product {
  constructor(
    id,
    title,
    price,
    description,
    image,
    category,
    rating = null,
    stock = 100,
    discount = 0,
  ) {
    this.id = id;
    this.title = title;
    this.price = price;
    this.description = description;
    this.image = image;
    this.category = category;
    this.rating = rating;
    this.stock = typeof stock === "number" ? stock : Number(stock) || 0;
    this.discount =
      typeof discount === "number" ? discount : Number(discount) || 0; // percent 0-100
  }

  getDiscountedPrice() {
    if (this.discount && this.discount > 0)
      return +(this.price * (1 - this.discount / 100)).toFixed(2);
    return this.price;
  }

  renderCard() {
    const short =
      this.title.length > 52 ? this.title.slice(0, 52) + "…" : this.title;
    const outOfStock = this.stock <= 0;
    const discounted = this.discount && this.discount > 0;
    const priceHtml = discounted
      ? `<p class="product-card__price"><span class="price-old">$${this.price.toFixed(2)}</span> <span class="price-new">$${this.getDiscountedPrice().toFixed(2)}</span></p>`
      : `<p class="product-card__price">$${this.price.toFixed(2)}</p>`;
    const stockHtml = outOfStock
      ? `<div class="product-card__sold-out">Товар закончился</div>`
      : `<div class="product-card__stock">Остаток: ${this.stock}</div>`;
    const badge = discounted
      ? `<div class="product-card__badge">-${this.discount}%</div>`
      : "";

    return `
      <article class="product-card${outOfStock ? " product-sold-out" : ""}">
        <div class="product-card__img-wrap">
          ${badge}
          <img src="${this.image}" alt="${this.title}" class="product-card__img" loading="lazy">
        </div>
        <div class="product-card__body">
          <span class="product-card__cat">${this.category}</span>
          <h3 class="product-card__title">${short}</h3>
          ${priceHtml}
          ${stockHtml}
          <a href="product.html?id=${this.id}" class="btn btn--primary">Подробнее</a>
        </div>
      </article>`;
  }
}

class CartItem {
  constructor(product, quantity = 1) {
    this.product = product;
    this.quantity = quantity;
  }

  getTotalPrice() {
    const unit =
      typeof this.product.getDiscountedPrice === "function"
        ? this.product.getDiscountedPrice()
        : this.product.price;
    return unit * this.quantity;
  }
}

class Cart {
  constructor() {
    this.items = [];
  }

  addProduct(product) {
    return this.addProductQty(product, 1);
  }

  addProductQty(product, qty = 1) {
    const pid = String(product.id);
    const existing = this.items.find((i) => String(i.product.id) === pid);
    const available =
      typeof product.stock === "number"
        ? product.stock
        : Number(product.stock) || 0;
    if (existing) {
      const target = Math.min(available, existing.quantity + qty);
      if (target === existing.quantity) return false; // cannot add more
      existing.quantity = target;
    } else {
      const addQty = Math.min(available, qty);
      if (addQty <= 0) return false;
      this.items.push(new CartItem(product, addQty));
    }
    this.saveToStorage();
    return true;
  }

  removeProduct(productId) {
    this.items = this.items.filter(
      (i) => String(i.product.id) !== String(productId),
    );
    this.saveToStorage();
  }

  getTotal() {
    return this.items.reduce((sum, i) => sum + i.getTotalPrice(), 0);
  }

  clear() {
    this.items = [];
    this.saveToStorage();
  }

  saveToStorage() {
    localStorage.setItem("cart", JSON.stringify(this.items));
  }

  loadFromStorage() {
    const raw = localStorage.getItem("cart");
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      this.items = parsed.map((item) => {
        const p = item.product || {};
        const product = new Product(
          p.id,
          p.title,
          p.price,
          p.description,
          p.image,
          p.category,
          p.rating || null,
          p.stock ?? 0,
          p.discount ?? 0,
        );
        return new CartItem(product, item.quantity);
      });
    } catch {
      this.items = [];
    }
  }
}
