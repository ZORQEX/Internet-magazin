function getCurrentUser() {
  const raw = localStorage.getItem('currentUser');
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw);
    return new User(obj.name, obj.email, obj.password);
  } catch {
    return null;
  }
}

function setCurrentUser(user) {
  localStorage.setItem('currentUser', JSON.stringify(user));
}

function logoutUser() {
  localStorage.removeItem('currentUser');
  window.location.href = 'index.html';
}

function updateCartIcon() {
  const raw = localStorage.getItem('cart');
  let count = 0;
  if (raw) {
    try {
      count = JSON.parse(raw).reduce((s, i) => s + (i.quantity || 0), 0);
    } catch {}
  }
  const badge = document.getElementById('cart-badge');
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
    badge.classList.remove('badge-bounce');
    void badge.offsetWidth;
    badge.classList.add('badge-bounce');
  }
}

function applyTheme() {
  const saved = localStorage.getItem('theme');
  if (saved === 'light') document.body.classList.add('light-mode');
  else document.body.classList.remove('light-mode');
}

function toggleTheme() {
  const isLight = document.body.classList.toggle('light-mode');
  localStorage.setItem('theme', isLight ? 'light' : 'dark');
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.textContent = isLight ? '🌙' : '☀';
}

applyTheme();

function renderHeader() {
  const headerEl = document.getElementById('header');
  if (!headerEl) return;

  const user = getCurrentUser();
  const isLight = document.body.classList.contains('light-mode');
  const userSection = user
    ? `<div class="header__user-info">
         <span class="header__greeting">Привет, ${user.name}</span>
         <a href="profile.html" class="btn btn--outline btn--sm">Профиль</a>
         <button class="btn btn--outline btn--sm" onclick="logoutUser()">Выйти</button>
       </div>`
    : `<a href="auth.html" class="btn btn--outline btn--sm">Вход / Регистрация</a>`;

  headerEl.innerHTML = `
    <div class="header__inner container">
      <a href="index.html" class="header__logo">ShopWave</a>
      <nav class="header__nav">
        <a href="index.html" class="header__nav-link">Главная</a>
        <a href="cart.html" class="header__nav-link header__cart-link">
          Корзина
          <span class="cart-badge" id="cart-badge" style="display:none">0</span>
        </a>
      </nav>
      <div class="header__user">
        <button id="theme-toggle" class="btn btn--outline btn--sm theme-btn" onclick="toggleTheme()" title="Сменить тему">${isLight ? '🌙' : '☀'}</button>
        ${userSection}
      </div>
    </div>`;

  updateCartIcon();
}

renderHeader();
