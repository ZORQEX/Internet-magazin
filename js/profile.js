function renderProfile() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'auth.html';
    return;
  }

  const container = document.getElementById('profile-content');
  const initials = user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  container.innerHTML = `
    <div class="profile-layout">

      <!-- User info block -->
      <section class="profile-card">
        <div class="profile-avatar">${initials}</div>
        <div class="profile-info" id="profile-info-view">
          <p class="profile-name">${user.name}</p>
          <p class="profile-email">${user.email}</p>
          <button class="btn btn--outline btn--sm" id="edit-profile-btn">Редактировать</button>
        </div>
        <div class="profile-info profile-edit-form pane--hidden" id="profile-info-edit">
          <div class="form-group">
            <label>Имя</label>
            <input id="edit-name" type="text" value="${user.name}">
          </div>
          <div class="profile-edit-actions">
            <button class="btn btn--primary btn--sm" id="save-profile-btn">Сохранить</button>
            <button class="btn btn--outline btn--sm" id="cancel-edit-btn">Отмена</button>
          </div>
        </div>
      </section>

      <!-- Saved cards -->
      <section class="profile-card">
        <h2 class="profile-section-title">💳 Сохранённые карты</h2>
        <div id="saved-cards-list">${renderSavedCards()}</div>
      </section>

      <!-- Order history -->
      <section class="profile-card">
        <h2 class="profile-section-title">📦 История заказов</h2>
        <div id="orders-list">${renderOrderHistory()}</div>
      </section>

    </div>`;

  // Edit profile toggle
  document.getElementById('edit-profile-btn').onclick = () => {
    document.getElementById('profile-info-view').classList.add('pane--hidden');
    document.getElementById('profile-info-edit').classList.remove('pane--hidden');
  };
  document.getElementById('cancel-edit-btn').onclick = () => {
    document.getElementById('profile-info-edit').classList.add('pane--hidden');
    document.getElementById('profile-info-view').classList.remove('pane--hidden');
  };
  document.getElementById('save-profile-btn').onclick = () => {
    const newName = document.getElementById('edit-name').value.trim();
    if (!newName) return;
    user.name = newName;
    setCurrentUser(user);
    renderProfile();
  };

  bindDeleteCardBtns();
  bindAddCardBtn();

  // Order expand/collapse
  document.querySelectorAll('.order-toggle').forEach(btn => {
    btn.onclick = () => {
      const body = btn.closest('.order-card').querySelector('.order-body');
      const isOpen = body.style.display === 'block';
      body.style.display = isOpen ? 'none' : 'block';
      btn.textContent = isOpen ? '▼' : '▲';
    };
  });
}

function bindDeleteCardBtns() {
  document.querySelectorAll('.delete-card-btn').forEach(btn => {
    btn.onclick = () => {
      const idx = parseInt(btn.dataset.idx);
      const cards = getSavedCards();
      cards.splice(idx, 1);
      localStorage.setItem('savedCards', JSON.stringify(cards));
      document.getElementById('saved-cards-list').innerHTML = renderSavedCards();
      bindDeleteCardBtns();
      bindAddCardBtn();
    };
  });
}

function getSavedCards() {
  try { return JSON.parse(localStorage.getItem('savedCards') || '[]'); } catch { return []; }
}

function renderSavedCards() {
  const cards = getSavedCards();
  const rows = cards.length
    ? cards.map((c, i) => `
        <div class="saved-card-row">
          <span class="saved-card-chip">${c.type || 'Карта'} ****${c.last4}</span>
          <span class="saved-card-exp">до ${c.expiry}</span>
          <button class="btn btn--danger btn--sm delete-card-btn" data-idx="${i}">✕</button>
        </div>`).join('')
    : '<p class="empty-state" style="padding:1rem 0">Нет сохранённых карт</p>';
  return rows + `<button class="btn btn--outline btn--sm" id="add-card-btn" style="margin-top:.75rem">+ Добавить карту</button>`;
}

function bindAddCardBtn() {
  const btn = document.getElementById('add-card-btn');
  if (btn) btn.onclick = () => {
    if (typeof openAddCardModal === 'function') openAddCardModal();
  };
}

function renderOrderHistory() {
  let orders;
  try { orders = JSON.parse(localStorage.getItem('orders') || '[]'); } catch { orders = []; }

  if (!orders.length) return '<p class="empty-state" style="padding:1rem 0">У вас пока нет заказов</p>';

  return orders.map(o => {
    const statusClass = o.status === 'Доставлен' ? 'badge--success' : 'badge--warning';
    return `
      <div class="order-card">
        <div class="order-header">
          <div class="order-meta">
            <span class="order-id">Заказ #${o.id}</span>
            <span class="order-date">${o.date}</span>
            <span class="order-badge ${statusClass}">${o.status}</span>
          </div>
          <div class="order-header-right">
            <span class="order-total-sm">$${Number(o.total).toFixed(2)}</span>
            <button class="btn btn--outline btn--sm order-toggle">▼</button>
          </div>
        </div>
        <div class="order-body" style="display:none">
          <p class="order-address">📍 ${o.address}</p>
          <div class="order-items-list">
            ${(o.items || []).map(i => `
              <div class="order-item-row">
                <img src="${i.product.image}" alt="${i.product.title}" class="order-item-img">
                <span class="order-item-title">${i.product.title.slice(0, 45)}…</span>
                <span class="order-item-qty">× ${i.quantity}</span>
                <span class="order-item-price">$${(i.product.price * i.quantity).toFixed(2)}</span>
              </div>`).join('')}
          </div>
        </div>
      </div>`;
  }).join('');
}

document.addEventListener('DOMContentLoaded', renderProfile);
