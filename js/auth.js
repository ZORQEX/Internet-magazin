function registerUser(name, email, password) {
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('Email уже зарегистрирован');
  }
  const user = new User(name, email, password);
  users.push({ name: user.name, email: user.email, password: user.password });
  localStorage.setItem('users', JSON.stringify(users));
  return user;
}

function loginUser(email, password) {
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const data = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!data) throw new Error('Пользователь не найден');
  const user = new User(data.name, data.email, data.password);
  if (!user.checkPassword(password)) throw new Error('Неверный пароль');
  setCurrentUser(user);
  return user;
}

/* ── helpers ── */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
}

function clearErrors(...ids) {
  ids.forEach(id => showError(id, ''));
}

/* ── tabs ── */
function setupTabs() {
  const btns = document.querySelectorAll('.tab-btn');
  const loginPane = document.getElementById('login-pane');
  const registerPane = document.getElementById('register-pane');

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('tab-btn--active'));
      btn.classList.add('tab-btn--active');
      if (btn.dataset.tab === 'login') {
        loginPane.classList.remove('pane--hidden');
        registerPane.classList.add('pane--hidden');
      } else {
        loginPane.classList.add('pane--hidden');
        registerPane.classList.remove('pane--hidden');
      }
    });
  });
}

/* ── login form ── */
function setupLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    clearErrors('err-login-email', 'err-login-password', 'err-login-general');

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    let ok = true;

    if (!email) { showError('err-login-email', 'Введите email'); ok = false; }
    else if (!isValidEmail(email)) { showError('err-login-email', 'Неверный формат email'); ok = false; }
    if (!password) { showError('err-login-password', 'Введите пароль'); ok = false; }
    if (!ok) return;

    try {
      loginUser(email, password);
      const returnUrl = sessionStorage.getItem('returnUrl');
      sessionStorage.removeItem('returnUrl');
      window.location.href = returnUrl || 'index.html';
    } catch (err) {
      showError('err-login-general', err.message);
    }
  });
}

/* ── register form ── */
function setupRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    clearErrors('err-reg-name', 'err-reg-email', 'err-reg-password', 'err-reg-general');

    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    let ok = true;

    if (!name) { showError('err-reg-name', 'Введите имя'); ok = false; }
    if (!email) { showError('err-reg-email', 'Введите email'); ok = false; }
    else if (!isValidEmail(email)) { showError('err-reg-email', 'Неверный формат email'); ok = false; }
    if (!password) { showError('err-reg-password', 'Введите пароль'); ok = false; }
    else if (password.length < 6) { showError('err-reg-password', 'Пароль минимум 6 символов'); ok = false; }
    if (!ok) return;

    try {
      const user = registerUser(name, email, password);
      setCurrentUser(user);
      const returnUrl = sessionStorage.getItem('returnUrl');
      sessionStorage.removeItem('returnUrl');
      window.location.href = returnUrl || 'index.html';
    } catch (err) {
      showError('err-reg-general', err.message);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (getCurrentUser()) {
    window.location.href = 'index.html';
    return;
  }
  setupTabs();
  setupLoginForm();
  setupRegisterForm();
});
