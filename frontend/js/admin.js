/* ============================================================
   VR Frames — Admin Dashboard (Products, Orders, Users, Messages)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const token = window.VRAPI.getToken();
  const storedUser = window.VRAPI.getStoredUser();

  if (!token) {
    window.location.href = 'login.html?next=admin.html';
    return;
  }
  if (storedUser && storedUser.role !== 'admin') {
    window.VRUI.showToast('Administrator privileges required.', 'error');
    window.location.href = 'dashboard.html';
    return;
  }

  let categories = [];
  let products = [];

  const modal = document.getElementById('product-modal');
  const form = document.getElementById('product-form');
  const formAlert = document.getElementById('product-form-alert');

  // Verify admin role server-side
  try {
    const me = await window.VRAPI.getMe();
    if (me.data.user.role !== 'admin') {
      window.location.href = 'dashboard.html';
      return;
    }
    window.VRAPI.setSession(null, me.data.user);
  } catch {
    window.VRAPI.clearSession();
    window.location.href = 'login.html?next=admin.html';
    return;
  }

  // Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`)?.classList.add('active');
    });
  });

  function openModal(product = null) {
    formAlert.innerHTML = '';
    form.reset();
    document.getElementById('pf-id').value = product ? product.id : '';
    document.getElementById('modal-product-title').textContent = product ? 'Edit Product' : 'Add New Product';

    if (product) {
      document.getElementById('pf-name').value = product.name;
      document.getElementById('pf-category').value = String(product.category_id);
      document.getElementById('pf-price').value = product.price;
      document.getElementById('pf-compare').value = product.compare_at_price ?? '';
      document.getElementById('pf-stock').value = product.stock;
      document.getElementById('pf-sizes').value = product.size_options;
      document.getElementById('pf-material').value = product.material || '';
      document.getElementById('pf-color').value = product.color || '';
      document.getElementById('pf-image').value = product.image_url;
      document.getElementById('pf-description').value = product.description;
      document.getElementById('pf-featured').checked = Boolean(product.is_featured);
      document.getElementById('pf-active').checked = Boolean(product.is_active);
    } else {
      document.getElementById('pf-active').checked = true;
      document.getElementById('pf-image').value = 'images/cat-photo-frames.jpg';
    }

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  document.getElementById('open-add-product-btn')?.addEventListener('click', () => openModal(null));
  document.getElementById('close-product-modal')?.addEventListener('click', closeModal);
  document.getElementById('cancel-product-modal')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  async function loadStats() {
    try {
      const res = await window.VRAPI.getAdminStats();
      const s = res.data.stats;
      document.getElementById('adm-revenue').textContent = window.VRUI.formatINR(s.revenue);
      document.getElementById('adm-orders').textContent = String(s.totalOrders);
      document.getElementById('adm-products').textContent = String(s.totalProducts);
      document.getElementById('adm-users').textContent = String(s.totalUsers);

      const unreadBadge = document.getElementById('adm-unread-badge');
      if (s.unreadMessages > 0) {
        unreadBadge.textContent = String(s.unreadMessages);
        unreadBadge.classList.remove('hidden');
      } else {
        unreadBadge.classList.add('hidden');
      }
    } catch (err) {
      window.VRUI.showToast(err.message, 'error');
    }
  }

  async function loadCategories() {
    const res = await window.VRAPI.getCategories();
    categories = res.data.categories || [];
    document.getElementById('pf-category').innerHTML = categories
      .map((c) => `<option value="${c.id}">${window.VRUI.escapeHtml(c.name)}</option>`)
      .join('');
  }

  async function loadProducts() {
    const tbody = document.getElementById('adm-products-body');
    const res = await window.VRAPI.getAdminProducts();
    products = res.data.products || [];

    if (!products.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-muted">No products found.</td></tr>';
      return;
    }

    tbody.innerHTML = products
      .map(
        (p) => `
        <tr>
          <td><img src="${window.VRUI.escapeHtml(p.image_url)}" alt="" class="table-thumb" /></td>
          <td>
            <strong>${window.VRUI.escapeHtml(p.name)}</strong>
            ${p.is_featured ? '<span class="badge badge-gold" style="margin-left:6px;">Featured</span>' : ''}
          </td>
          <td>${window.VRUI.escapeHtml(p.category_name)}</td>
          <td><strong>${window.VRUI.formatINR(p.price)}</strong></td>
          <td>${p.stock}</td>
          <td><span class="badge ${p.is_active ? 'badge-success' : 'badge-danger'}">${p.is_active ? 'Active' : 'Hidden'}</span></td>
          <td>
            <div class="action-group">
              <button type="button" class="btn btn-ghost btn-sm js-edit-prod" data-id="${p.id}">Edit</button>
              <button type="button" class="btn btn-danger btn-sm js-del-prod" data-id="${p.id}" data-name="${window.VRUI.escapeHtml(p.name)}">Delete</button>
            </div>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('.js-edit-prod').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = products.find((x) => x.id === Number(btn.dataset.id));
        if (found) openModal(found);
      });
    });

    tbody.querySelectorAll('.js-del-prod').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm(`Delete "${btn.dataset.name}" permanently?`)) return;
        try {
          await window.VRAPI.deleteProduct(Number(btn.dataset.id));
          window.VRUI.showToast('Product deleted.', 'success');
          await Promise.all([loadProducts(), loadStats()]);
        } catch (err) {
          window.VRUI.showToast(err.message, 'error');
        }
      });
    });
  }

  async function loadOrders() {
    const tbody = document.getElementById('adm-orders-body');
    const filter = document.getElementById('adm-order-filter').value;
    const res = await window.VRAPI.getAllOrders(filter);
    const orders = res.data.orders || [];

    if (!orders.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-muted">No orders match this filter.</td></tr>';
      return;
    }

    const statuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    tbody.innerHTML = orders
      .map(
        (o) => `
        <tr>
          <td><strong>${window.VRUI.escapeHtml(o.order_number)}</strong></td>
          <td>
            <strong>${window.VRUI.escapeHtml(o.shipping_name)}</strong>
            <div class="text-muted" style="font-size:0.78rem;">${window.VRUI.escapeHtml(o.shipping_email)}</div>
          </td>
          <td>${(o.items || []).map((i) => `${window.VRUI.escapeHtml(i.product_name)} ×${i.quantity}`).join('<br />')}</td>
          <td><strong>${window.VRUI.formatINR(o.total)}</strong></td>
          <td>${window.VRUI.formatDate(o.created_at)}</td>
          <td>
            <select class="form-control js-order-status" data-id="${o.id}" style="min-width:135px;padding:7px 10px;">
              ${statuses
                .map(
                  (st) =>
                    `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st.charAt(0).toUpperCase() + st.slice(1)}</option>`
                )
                .join('')}
            </select>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('.js-order-status').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await window.VRAPI.updateOrderStatus(Number(sel.dataset.id), sel.value);
          window.VRUI.showToast(`Order updated to "${sel.value}".`, 'success');
          loadStats();
        } catch (err) {
          window.VRUI.showToast(err.message, 'error');
        }
      });
    });
  }

  async function loadUsers() {
    const tbody = document.getElementById('adm-users-body');
    const res = await window.VRAPI.getAdminUsers();
    const users = res.data.users || [];

    if (!users.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-muted">No users found.</td></tr>';
      return;
    }

    tbody.innerHTML = users
      .map(
        (u) => `
        <tr>
          <td><strong>${window.VRUI.escapeHtml(u.full_name)}</strong></td>
          <td>${window.VRUI.escapeHtml(u.email)}</td>
          <td>${window.VRUI.escapeHtml(u.phone || '—')}</td>
          <td><span class="badge ${u.role === 'admin' ? 'badge-gold' : 'badge-dark'}">${window.VRUI.escapeHtml(u.role)}</span></td>
          <td>${Number(u.order_count || 0)}</td>
          <td>${window.VRUI.formatINR(u.total_spent || 0)}</td>
          <td>${window.VRUI.formatDate(u.created_at)}</td>
        </tr>
      `
      )
      .join('');
  }

  async function loadMessages() {
    const tbody = document.getElementById('adm-messages-body');
    const res = await window.VRAPI.getContactMessages();
    const messages = res.data.messages || [];

    if (!messages.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-muted">No contact messages yet.</td></tr>';
      return;
    }

    tbody.innerHTML = messages
      .map(
        (m) => `
        <tr>
          <td>
            <strong>${window.VRUI.escapeHtml(m.name)}</strong>
            <div class="text-muted" style="font-size:0.78rem;">${window.VRUI.escapeHtml(m.email)}</div>
          </td>
          <td style="max-width:340px;">
            <strong>${window.VRUI.escapeHtml(m.subject)}</strong>
            <div class="text-muted" style="font-size:0.83rem;margin-top:4px;">${window.VRUI.escapeHtml(m.message)}</div>
          </td>
          <td>${window.VRUI.formatDate(m.created_at)}</td>
          <td>
            <select class="form-control js-msg-status" data-id="${m.id}" style="min-width:115px;padding:7px 10px;">
              <option value="unread" ${m.status === 'unread' ? 'selected' : ''}>Unread</option>
              <option value="read" ${m.status === 'read' ? 'selected' : ''}>Read</option>
              <option value="replied" ${m.status === 'replied' ? 'selected' : ''}>Replied</option>
            </select>
          </td>
          <td>
            <button type="button" class="btn btn-danger btn-sm js-del-msg" data-id="${m.id}">Delete</button>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('.js-msg-status').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await window.VRAPI.updateContactStatus(Number(sel.dataset.id), sel.value);
          window.VRUI.showToast('Message status updated.', 'success');
          loadStats();
        } catch (err) {
          window.VRUI.showToast(err.message, 'error');
        }
      });
    });

    tbody.querySelectorAll('.js-del-msg').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this contact message?')) return;
        try {
          await window.VRAPI.deleteContactMessage(Number(btn.dataset.id));
          window.VRUI.showToast('Message deleted.', 'success');
          await Promise.all([loadMessages(), loadStats()]);
        } catch (err) {
          window.VRUI.showToast(err.message, 'error');
        }
      });
    });
  }

  // Save product (Create / Edit)
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    formAlert.innerHTML = '';

    const id = document.getElementById('pf-id').value;
    const payload = {
      name: document.getElementById('pf-name').value.trim(),
      categoryId: Number(document.getElementById('pf-category').value),
      price: Number(document.getElementById('pf-price').value),
      compareAtPrice: document.getElementById('pf-compare').value === '' ? null : Number(document.getElementById('pf-compare').value),
      stock: Number(document.getElementById('pf-stock').value),
      sizeOptions: document.getElementById('pf-sizes').value.trim(),
      material: document.getElementById('pf-material').value.trim(),
      color: document.getElementById('pf-color').value.trim(),
      imageUrl: document.getElementById('pf-image').value.trim(),
      description: document.getElementById('pf-description').value.trim(),
      isFeatured: document.getElementById('pf-featured').checked,
      isActive: document.getElementById('pf-active').checked,
    };

    try {
      if (id) {
        await window.VRAPI.updateProduct(id, payload);
        window.VRUI.showToast('Product updated!', 'success');
      } else {
        await window.VRAPI.createProduct(payload);
        window.VRUI.showToast('Product added!', 'success');
      }
      closeModal();
      await Promise.all([loadProducts(), loadStats()]);
    } catch (err) {
      formAlert.innerHTML = `<div class="alert alert-error">${window.VRUI.escapeHtml(err.message)}</div>`;
    }
  });

  document.getElementById('adm-order-filter')?.addEventListener('change', loadOrders);

  await loadCategories();
  await Promise.all([loadStats(), loadProducts(), loadOrders(), loadUsers(), loadMessages()]);
});
