/* ===== Система отзывов ===== */
const REVIEWS_KEY = "reviews";

let _reviewSelectedRating = 0;
let _reviewProductId = null;

/* ---- Хранилище ---- */
function _getAllReviews() {
  try {
    return JSON.parse(localStorage.getItem(REVIEWS_KEY) || "{}");
  } catch {
    return {};
  }
}

function _getProductReviews(productId) {
  const all = _getAllReviews();
  const list = all[String(productId)];
  return Array.isArray(list) ? list : [];
}

function _saveProductReview(productId, review) {
  const all = _getAllReviews();
  const key = String(productId);
  if (!Array.isArray(all[key])) all[key] = [];
  all[key].push(review);
  try {
    localStorage.setItem(REVIEWS_KEY, JSON.stringify(all));
  } catch {}
}

/* ---- Хелперы ---- */
function _reviewPlural(n) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return "отзывов";
  if (b === 1) return "отзыв";
  if (b > 1 && b < 5) return "отзыва";
  return "отзывов";
}

function _escapeReview(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function _formatReviewDate(ts) {
  try {
    return new Date(ts).toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function _reviewToast(msg) {
  const note = document.createElement("div");
  note.className = "co-success-toast";
  note.textContent = msg;
  document.body.appendChild(note);
  setTimeout(() => note.remove(), 3000);
}

function _starsDisplay(rating) {
  let html = "";
  for (let i = 1; i <= 5; i++) {
    html +=
      i <= rating
        ? '<span class="star-filled">★</span>'
        : '<span class="star-empty">☆</span>';
  }
  return html;
}

/* ---- Рендер секции отзывов ---- */
function renderReviews() {
  const section = document.getElementById("reviews-section");
  if (!section) return;

  const productId = new URLSearchParams(window.location.search).get("id");
  if (!productId) return;
  _reviewProductId = productId;

  const reviews = _getProductReviews(productId)
    .slice()
    .sort((a, b) => b.date - a.date); // новые первыми

  const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;
  const nameValue = user && user.name ? user.name : "";

  let averageHtml = "";
  let listHtml = "";

  if (reviews.length) {
    const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
    averageHtml = `
      <div class="reviews-average">
        <span class="reviews-average__star">★</span>
        <span class="reviews-average__value">${avg.toFixed(1)}</span>
        <span class="reviews-average__count">(${reviews.length} ${_reviewPlural(reviews.length)})</span>
      </div>`;
    listHtml = reviews
      .map(
        (r) => `
      <div class="review-card">
        <div class="review-card__head">
          <span class="review-card__author">${_escapeReview(r.author)}</span>
          <span class="review-card__date">${_formatReviewDate(r.date)}</span>
        </div>
        <div class="review-card__stars">${_starsDisplay(r.rating)}</div>
        <p class="review-card__text">${_escapeReview(r.text)}</p>
      </div>`,
      )
      .join("");
  } else {
    listHtml = `<p class="reviews-empty">Будьте первым, кто оставит отзыв</p>`;
  }

  section.innerHTML = `
    <div class="reviews">
      <div class="review-form-block">
        <h3 class="reviews__subtitle">Оставить отзыв</h3>
        <div class="form-group">
          <label>Ваше имя *</label>
          <input id="review-name" type="text" placeholder="Ваше имя" value="${_escapeReview(nameValue)}">
          <span class="error-message" id="err-review-name"></span>
        </div>
        <div class="form-group">
          <label>Оценка *</label>
          <div class="star-rating" id="review-stars">
            ${[1, 2, 3, 4, 5]
              .map(
                (n) =>
                  `<span class="star-empty" data-value="${n}">☆</span>`,
              )
              .join("")}
          </div>
          <span class="error-message" id="err-review-rating"></span>
        </div>
        <div class="form-group">
          <label>Ваш отзыв *</label>
          <textarea id="review-text" class="review-textarea" rows="4" placeholder="Поделитесь впечатлениями (минимум 10 символов)"></textarea>
          <span class="error-message" id="err-review-text"></span>
        </div>
        <button class="btn btn--primary" id="review-submit">Отправить отзыв</button>
      </div>

      <div class="reviews-list-block">
        <h2 class="reviews__title">Отзывы покупателей</h2>
        ${averageHtml}
        <div id="reviews-list">${listHtml}</div>
      </div>
    </div>`;

  _bindReviewForm();
}

/* ---- Логика формы (звёзды + валидация) ---- */
function _bindReviewForm() {
  _reviewSelectedRating = 0;

  const starsWrap = document.getElementById("review-stars");
  const stars = starsWrap
    ? Array.from(starsWrap.querySelectorAll("span"))
    : [];

  function paint(upTo) {
    stars.forEach((s) => {
      const v = Number(s.dataset.value);
      if (v <= upTo) {
        s.textContent = "★";
        s.className = "star-filled";
      } else {
        s.textContent = "☆";
        s.className = "star-empty";
      }
    });
  }

  stars.forEach((s) => {
    s.addEventListener("mouseenter", () => paint(Number(s.dataset.value)));
    s.addEventListener("click", () => {
      _reviewSelectedRating = Number(s.dataset.value);
      paint(_reviewSelectedRating);
    });
  });
  if (starsWrap) {
    starsWrap.addEventListener("mouseleave", () =>
      paint(_reviewSelectedRating),
    );
  }

  const submit = document.getElementById("review-submit");
  if (submit) submit.onclick = _submitReview;
}

function _submitReview() {
  const nameInput = document.getElementById("review-name");
  const textInput = document.getElementById("review-text");
  const errName = document.getElementById("err-review-name");
  const errRating = document.getElementById("err-review-rating");
  const errText = document.getElementById("err-review-text");

  const name = (nameInput?.value || "").trim();
  const text = (textInput?.value || "").trim();

  if (errName) errName.textContent = "";
  if (errRating) errRating.textContent = "";
  if (errText) errText.textContent = "";

  let ok = true;
  if (!name) {
    if (errName) errName.textContent = "Введите имя";
    ok = false;
  }
  if (!_reviewSelectedRating) {
    if (errRating) errRating.textContent = "Выберите оценку";
    ok = false;
  }
  if (text.length < 10) {
    if (errText) errText.textContent = "Минимум 10 символов";
    ok = false;
  }
  if (!ok) return;

  const review = {
    id: `r_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    author: name,
    rating: _reviewSelectedRating,
    text,
    date: Date.now(),
  };

  _saveProductReview(_reviewProductId, review);
  _reviewToast("Отзыв добавлен!");
  renderReviews(); // форма очищается, новый отзыв — вверху списка
}

document.addEventListener("DOMContentLoaded", renderReviews);
