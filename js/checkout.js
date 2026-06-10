let _coStep = 1;
let _coData = {};

function openCheckoutModal() {
  if (!selectedIds || !selectedIds.size) {
    alert("Выберите товары для оформления заказа");
    return;
  }
  const cart = getCart();
  const items = cart.items.filter((i) => selectedIds.has(String(i.product.id)));
  if (!items.length) {
    alert("Выберите товары для оформления заказа");
    return;
  }

  _coData = { items, total: items.reduce((s, i) => s + i.getTotalPrice(), 0) };
  _coStep = 1;
  _coRenderModal();
}

function _coRenderModal() {
  let overlay = document.getElementById("co-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "co-overlay";
    document.body.appendChild(overlay);
  }

  overlay.innerHTML = `
    <div class="modal-overlay">
      <div class="modal-card">
        <button class="modal-close" id="co-close">✕</button>
        <div class="step-indicator">
          ${[1, 2, 3]
            .map(
              (n, idx) => `
            <div class="step-item${_coStep === n ? " active" : _coStep > n ? " done" : ""}">
              <div class="step-circle">${_coStep > n ? "✓" : n}</div>
              <span class="step-label">${["Доставка", "Оплата", "Подтверждение"][idx]}</span>
            </div>
            ${n < 3 ? `<div class="step-line${_coStep > n ? " done" : ""}"></div>` : ""}
          `,
            )
            .join("")}
        </div>
        <div id="co-content">${_coStepHtml(_coStep)}</div>
      </div>
    </div>`;

  document.getElementById("co-close").onclick = _coClose;
  overlay.querySelector(".modal-overlay").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) _coClose();
  });
  _coBindStep(_coStep);
  overlay.querySelector("input")?.focus();
}

function _coClose() {
  const el = document.getElementById("co-overlay");
  if (el) el.remove();
}

function _coGoStep(n) {
  _coStep = n;
  _coRenderModal();
}

/* ---- Step HTML ---- */
function _coStepHtml(step) {
  if (step === 1)
    return `
    <h2 class="modal-title">Доставка</h2>
    <div class="form-group">
      <label>Полное имя *</label>
      <input id="co-name" type="text" placeholder="Иван Иванов" value="${_coData.delivery?.name || ""}">
      <span class="error-message" id="err-co-name"></span>
    </div>
    <div class="form-group">
      <label>Телефон *</label>
      <input id="co-phone" type="tel" placeholder="+7 999 999-99-99" value="${_coData.delivery?.phone || ""}">
      <span class="error-message" id="err-co-phone"></span>
    </div>
    <div class="form-group">
      <label>Адрес доставки *</label>
      <input id="co-address" type="text" placeholder="ул. Пушкина, д. 1" value="${_coData.delivery?.address || ""}">
      <span class="error-message" id="err-co-address"></span>
    </div>
    <div class="form-group">
      <label>Город *</label>
      <input id="co-city" type="text" placeholder="Москва" value="${_coData.delivery?.city || ""}">
      <span class="error-message" id="err-co-city"></span>
    </div>
    <div class="modal-actions">
      <button class="btn btn--primary btn--full" id="co-next1">Далее →</button>
    </div>`;

  if (step === 2) {
    const saved = _coGetSavedCards();
    const savedSection = saved.length
      ? `
      <div class="saved-cards-list">
        <p class="saved-cards-label">Сохранённые карты:</p>
        ${saved
          .map(
            (c, i) => `
          <label class="saved-card-option">
            <input type="radio" name="saved-card" value="${i}" class="saved-card-radio">
            <span class="saved-card-info">${c.type || "Карта"} ****${c.last4} · ${c.expiry}</span>
          </label>`,
          )
          .join("")}
        <label class="saved-card-option">
          <input type="radio" name="saved-card" value="new" class="saved-card-radio" checked>
          <span>Новая карта</span>
        </label>
      </div>`
      : "";

    return `
      <h2 class="modal-title">Оплата</h2>
      <div class="card-preview" id="co-card-preview">
        <div class="card-preview__type" id="co-card-type"></div>
        <div class="card-preview__number" id="co-card-num">**** **** **** ****</div>
        <div class="card-preview__bottom">
          <div><span class="card-preview__lbl">Имя</span><div class="card-preview__name" id="co-card-holder">CARDHOLDER NAME</div></div>
          <div><span class="card-preview__lbl">До</span><div id="co-card-exp">MM/YY</div></div>
        </div>
      </div>
      ${savedSection}
      <div id="co-new-card-form">
        <div class="card-input-group">
          <label>Номер карты</label>
          <input id="co-card-number" type="text" placeholder="0000 0000 0000 0000" maxlength="19" inputmode="numeric" value="${_coData.payment?.number || ""}">
          <span class="error-message" id="err-co-card"></span>
        </div>
        <div class="card-input-group">
          <label>Имя на карте</label>
          <input id="co-card-name" type="text" placeholder="IVAN IVANOV" value="${_coData.payment?.name || ""}">
        </div>
        <div class="card-input-row">
          <div class="card-input-group">
            <label>Срок действия</label>
            <input id="co-card-expiry" type="text" placeholder="MM/YY" maxlength="5" value="${_coData.payment?.expiry || ""}">
            <span class="error-message" id="err-co-expiry"></span>
          </div>
          <div class="card-input-group">
            <label>CVV</label>
            <input id="co-card-cvv" type="password" placeholder="•••" maxlength="3" inputmode="numeric">
            <span class="error-message" id="err-co-cvv"></span>
          </div>
        </div>
        <label class="co-save-label">
          <input type="checkbox" id="co-save-card" ${_coData.payment?.saveCard ? "checked" : ""}> Сохранить карту
        </label>
      </div>
      <div class="modal-actions">
        <button class="btn btn--outline" id="co-back2">← Назад</button>
        <button class="btn btn--primary" id="co-next2">Далее →</button>
      </div>`;
  }

  // Step 3
  const d = _coData.delivery;
  const items = _coData.items;
  return `
    <h2 class="modal-title">Подтверждение заказа</h2>
    <div class="order-confirm">
      <p class="order-confirm__addr">📍 ${d.address}, ${d.city}</p>
      <p class="order-confirm__phone">📞 ${d.phone}</p>
      <div class="order-confirm__items">
        ${items
          .map(
            (i) => `
          <div class="order-confirm__item">
            <img src="${i.product.image}" alt="${i.product.title}" class="order-confirm__img">
            <span class="order-confirm__name">${i.product.title.slice(0, 40)}… × ${i.quantity}</span>
            <span class="order-confirm__price">$${i.getTotalPrice().toFixed(2)}</span>
          </div>`,
          )
          .join("")}
      </div>
      <p class="order-confirm__total">Итого: <strong>$${_coData.total.toFixed(2)}</strong></p>
    </div>
    <div class="modal-actions">
      <button class="btn btn--outline" id="co-back3">← Назад</button>
      <button class="btn btn--primary" id="co-confirm">Подтвердить заказ</button>
    </div>`;
}

/* ---- Step bindings ---- */
function _coBindStep(step) {
  if (step === 1) {
    document.getElementById("co-next1").onclick = () => {
      if (!_coValidateStep1()) return;
      _coData.delivery = {
        name: document.getElementById("co-name").value.trim(),
        phone: document.getElementById("co-phone").value.trim(),
        address: document.getElementById("co-address").value.trim(),
        city: document.getElementById("co-city").value.trim(),
      };
      _coGoStep(2);
    };
  }

  if (step === 2) {
    document.getElementById("co-back2").onclick = () => _coGoStep(1);

    // Card number formatting & preview
    const numInput = document.getElementById("co-card-number");
    const nameInput = document.getElementById("co-card-name");
    const expInput = document.getElementById("co-card-expiry");
    if (numInput) {
      numInput.addEventListener("input", () => {
        let v = numInput.value.replace(/\D/g, "").slice(0, 16);
        numInput.value = v.replace(/(.{4})/g, "$1 ").trim();
        const type = _coCardType(v);
        document.getElementById("co-card-num").textContent =
          numInput.value || "**** **** **** ****";
        const typeEl = document.getElementById("co-card-type");
        if (typeEl) typeEl.textContent = type;
      });
      // Trigger preview with existing value
      numInput.dispatchEvent(new Event("input"));
    }
    if (nameInput) {
      nameInput.addEventListener("input", () => {
        document.getElementById("co-card-holder").textContent =
          nameInput.value.toUpperCase() || "CARDHOLDER NAME";
      });
      nameInput.dispatchEvent(new Event("input"));
    }
    if (expInput) {
      expInput.addEventListener("input", () => {
        let v = expInput.value.replace(/\D/g, "").slice(0, 4);
        if (v.length >= 3) v = v.slice(0, 2) + "/" + v.slice(2);
        expInput.value = v;
        document.getElementById("co-card-exp").textContent =
          expInput.value || "MM/YY";
      });
      expInput.dispatchEvent(new Event("input"));
    }

    // Saved card toggle
    document.querySelectorAll(".saved-card-radio").forEach((r) => {
      r.addEventListener("change", () => {
        const newCardForm = document.getElementById("co-new-card-form");
        if (!newCardForm) return;
        if (r.value === "new") {
          newCardForm.style.display = "";
        } else {
          newCardForm.style.display = "none";
          const saved = _coGetSavedCards();
          const card = saved[parseInt(r.value)];
          if (card) {
            document.getElementById("co-card-num").textContent =
              `**** **** **** ${card.last4}`;
            document.getElementById("co-card-holder").textContent =
              card.name || "CARDHOLDER NAME";
            document.getElementById("co-card-exp").textContent = card.expiry;
            document.getElementById("co-card-type").textContent =
              card.type || "";
          }
        }
      });
    });
    // Set initial state if "new" is checked
    const newRadio = document.querySelector('.saved-card-radio[value="new"]');
    if (
      newRadio &&
      !newRadio.checked &&
      document.getElementById("co-new-card-form")
    ) {
      document.getElementById("co-new-card-form").style.display = "none";
    }

    document.getElementById("co-next2").onclick = () => {
      const selectedRadio = document.querySelector(".saved-card-radio:checked");
      if (selectedRadio && selectedRadio.value !== "new") {
        _coData.payment = { usingSaved: true };
        _coGoStep(3);
        return;
      }
      if (!_coValidateStep2()) return;
      const num = (
        document.getElementById("co-card-number")?.value || ""
      ).replace(/\s/g, "");
      const expiry = document.getElementById("co-card-expiry")?.value || "";
      const cardName = document.getElementById("co-card-name")?.value || "";
      _coData.payment = {
        number: num,
        last4: num.slice(-4),
        expiry,
        name: cardName,
        type: _coCardType(num),
        saveCard: document.getElementById("co-save-card")?.checked,
      };
      if (_coData.payment.saveCard) _coSaveCard(_coData.payment);
      _coGoStep(3);
    };
  }

  if (step === 3) {
    document.getElementById("co-back3").onclick = () => _coGoStep(2);
    document.getElementById("co-confirm").onclick = _coConfirmOrder;
  }
}

/* ---- Validation ---- */
function _coValidateStep1() {
  let ok = true;
  const fields = [
    { id: "co-name", err: "err-co-name", msg: "Введите имя" },
    {
      id: "co-phone",
      err: "err-co-phone",
      msg: "Введите телефон",
      pattern: /^[\d\s\+\-\(\)]{7,}$/,
    },
    { id: "co-address", err: "err-co-address", msg: "Введите адрес" },
    { id: "co-city", err: "err-co-city", msg: "Введите город" },
  ];
  fields.forEach((f) => {
    const inp = document.getElementById(f.id);
    const errEl = document.getElementById(f.err);
    const val = inp?.value.trim();
    let msg = "";
    if (!val) msg = f.msg;
    else if (f.pattern && !f.pattern.test(val)) msg = "Неверный формат";
    if (errEl) errEl.textContent = msg;
    if (msg) ok = false;
  });
  return ok;
}

function _coValidateStep2() {
  let ok = true;
  const num = (document.getElementById("co-card-number")?.value || "").replace(
    /\s/g,
    "",
  );
  const expiry = document.getElementById("co-card-expiry")?.value || "";
  const cvv = document.getElementById("co-card-cvv")?.value || "";

  const numErr = document.getElementById("err-co-card");
  const expErr = document.getElementById("err-co-expiry");
  const cvvErr = document.getElementById("err-co-cvv");

  if (numErr) {
    numErr.textContent = num.length < 16 ? "Введите номер карты (16 цифр)" : "";
    if (num.length < 16) ok = false;
  }

  if (expErr) {
    let expMsg = "";
    if (!/^\d{2}\/\d{2}$/.test(expiry)) {
      expMsg = "Формат MM/YY";
    } else {
      const [mm, yy] = expiry.split("/").map(Number);
      const now = new Date();
      const nowYY = now.getFullYear() % 100;
      const nowMM = now.getMonth() + 1;
      if (yy < nowYY || (yy === nowYY && mm < nowMM))
        expMsg = "Карта просрочена";
    }
    expErr.textContent = expMsg;
    if (expMsg) ok = false;
  }

  if (cvvErr) {
    cvvErr.textContent = cvv.length < 3 ? "CVV — 3 цифры" : "";
    if (cvv.length < 3) ok = false;
  }
  return ok;
}

/* ---- Card helpers ---- */
function _coCardType(num) {
  if (/^4/.test(num)) return "Visa";
  if (/^5[1-5]/.test(num) || /^2[2-7]/.test(num)) return "Mastercard";
  return "";
}

function _coGetSavedCards() {
  try {
    return JSON.parse(localStorage.getItem("savedCards") || "[]");
  } catch {
    return [];
  }
}

function _coSaveCard(payment) {
  try {
    const cards = _coGetSavedCards();
    const entry = {
      last4: payment.last4,
      expiry: payment.expiry,
      name: payment.name,
      type: payment.type,
    };
    if (
      !cards.some((c) => c.last4 === entry.last4 && c.expiry === entry.expiry)
    ) {
      cards.push(entry);
      localStorage.setItem("savedCards", JSON.stringify(cards));
    }
  } catch {}
}

/* ---- Confirm order ---- */
function _coConfirmOrder() {
  const order = {
    id: Date.now(),
    date: new Date().toLocaleDateString("ru-RU"),
    items: _coData.items.map((i) => ({
      product: {
        id: i.product.id,
        title: i.product.title,
        price: i.product.price,
        image: i.product.image,
      },
      quantity: i.quantity,
    })),
    total: _coData.total,
    address: `${_coData.delivery.address}, ${_coData.delivery.city}`,
    status: "Обрабатывается",
  };

  try {
    const orders = JSON.parse(localStorage.getItem("orders") || "[]");
    orders.unshift(order);
    localStorage.setItem("orders", JSON.stringify(orders));
  } catch {}

  // Remove only checked items from cart
  const cart = getCart();
  // Вычитаем остатки по каждому товару и сохраняем изменения
  _coData.items.forEach((i) => {
    try {
      const cur =
        typeof getStockFor === "function" ? getStockFor(i.product.id) : null;
      const base =
        cur === null || cur === undefined ? (i.product.stock ?? 0) : cur;
      const next = Math.max(0, Number(base) - Number(i.quantity));
      if (typeof setStockFor === "function") setStockFor(i.product.id, next);
    } catch (e) {}
    cart.removeProduct(i.product.id);
  });

  _coClose();
  if (typeof renderCart === "function") renderCart();
  if (typeof renderCatalog === "function") renderCatalog();

  // Show success notification
  const note = document.createElement("div");
  note.className = "co-success-toast";
  note.textContent = "✓ Заказ оформлен!";
  document.body.appendChild(note);
  setTimeout(() => note.remove(), 3000);
}

/* ---- Add Card Modal (used from profile page) ---- */
function openAddCardModal() {
  _coClose();
  const overlay = document.createElement("div");
  overlay.id = "co-overlay";
  overlay.className = "co-overlay";
  overlay.innerHTML = `
    <div class="modal-overlay">
      <div class="modal-card">
        <button class="modal-close" id="co-close">✕</button>
        <h2 class="modal-title">Добавить карту</h2>
        <div class="card-preview" id="co-card-preview">
          <div class="card-preview__type" id="co-card-type"></div>
          <div class="card-preview__number" id="co-card-num">**** **** **** ****</div>
          <div class="card-preview__bottom">
            <div><span class="card-preview__lbl">Имя</span><div class="card-preview__name" id="co-card-holder">CARDHOLDER NAME</div></div>
            <div><span class="card-preview__lbl">До</span><div id="co-card-exp">MM/YY</div></div>
          </div>
        </div>
        <div class="card-input-group">
          <label>Номер карты</label>
          <input id="co-card-number" type="text" placeholder="0000 0000 0000 0000" maxlength="19" inputmode="numeric">
          <span class="error-message" id="err-co-card"></span>
        </div>
        <div class="card-input-group">
          <label>Имя на карте</label>
          <input id="co-card-name" type="text" placeholder="IVAN IVANOV">
        </div>
        <div class="card-input-row">
          <div class="card-input-group">
            <label>Срок действия</label>
            <input id="co-card-expiry" type="text" placeholder="MM/YY" maxlength="5">
            <span class="error-message" id="err-co-expiry"></span>
          </div>
          <div class="card-input-group">
            <label>CVV</label>
            <input id="co-card-cvv" type="password" placeholder="•••" maxlength="3" inputmode="numeric">
            <span class="error-message" id="err-co-cvv"></span>
          </div>
        </div>
        <span class="error-message" id="err-co-dup" style="display:block;margin-bottom:.5rem"></span>
        <div class="modal-actions">
          <button class="btn btn--outline" id="co-ac-cancel">Отмена</button>
          <button class="btn btn--primary" id="co-ac-save">Сохранить карту</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  document.getElementById("co-close").onclick = _coClose;
  document.getElementById("co-ac-cancel").onclick = _coClose;
  overlay.querySelector(".modal-overlay").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) _coClose();
  });

  const numInput = document.getElementById("co-card-number");
  const nameInput = document.getElementById("co-card-name");
  const expInput = document.getElementById("co-card-expiry");

  numInput.addEventListener("input", () => {
    let v = numInput.value.replace(/\D/g, "").slice(0, 16);
    numInput.value = v.replace(/(.{4})/g, "$1 ").trim();
    document.getElementById("co-card-num").textContent =
      numInput.value || "**** **** **** ****";
    const typeEl = document.getElementById("co-card-type");
    if (typeEl) typeEl.textContent = _coCardType(v);
  });
  nameInput.addEventListener("input", () => {
    document.getElementById("co-card-holder").textContent =
      nameInput.value.toUpperCase() || "CARDHOLDER NAME";
  });
  expInput.addEventListener("input", () => {
    let v = expInput.value.replace(/\D/g, "").slice(0, 4);
    if (v.length >= 3) v = v.slice(0, 2) + "/" + v.slice(2);
    expInput.value = v;
    document.getElementById("co-card-exp").textContent =
      expInput.value || "MM/YY";
  });

  numInput.focus();

  document.getElementById("co-ac-save").onclick = () => {
    if (!_coValidateStep2()) return;
    const num = (
      document.getElementById("co-card-number")?.value || ""
    ).replace(/\s/g, "");
    const expiry = document.getElementById("co-card-expiry")?.value || "";
    const cardName = document.getElementById("co-card-name")?.value || "";
    const type = _coCardType(num);
    const last4 = num.slice(-4);
    const dupErr = document.getElementById("err-co-dup");
    if (
      _coGetSavedCards().some((c) => c.last4 === last4 && c.expiry === expiry)
    ) {
      if (dupErr) dupErr.textContent = "Такая карта уже сохранена";
      return;
    }
    if (dupErr) dupErr.textContent = "";
    _coSaveCard({ last4, expiry, name: cardName, type });
    _coClose();
    // Refresh profile cards list if present
    const listEl = document.getElementById("saved-cards-list");
    if (listEl && typeof renderSavedCards === "function") {
      listEl.innerHTML = renderSavedCards();
      if (typeof bindDeleteCardBtns === "function") bindDeleteCardBtns();
      if (typeof bindAddCardBtn === "function") bindAddCardBtn();
    }
  };
}
