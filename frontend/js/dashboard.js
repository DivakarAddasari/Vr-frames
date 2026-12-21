/* ============================================================
   VR Frames — Customer Dashboard
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  if (!window.VRAPI.getToken()) {
    window.location.href = 'login.html?next=dashboard.html';
    return;
  }

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`)?.classList.add('active');
    });
  });

  try {
    const [meRes, ordersRes] = await Promise.all([window.VRAPI.getMe(), window.VRAPI.getMyOrders()]);
    const user = meRes.data.user;
    const orders = ordersRes.data.orders || [];

    window.VRAPI.setSession(null, user);
    document.getElementById('dash-welcome').textContent = `Welcome, ${user.full_name.split(' ')[0]}`;
    document.getElementById('kpi-role').textContent = user.role;
    document.getElementById('kpi-orders').textContent = String(orders.length);

    const activeCount = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;
    const spent = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total), 0);

    document.getElementById('kpi-active').textContent = String(activeCount);
    document.getElementById('kpi-spent').textContent = window.VRUI.formatINR(spent);

    // Populate profile form
    document.getElementById('p-name').value = user.full_name || '';
    document.getElementById('p-email').value = user.email || '';
    document.getElementById('p-phone').value = user.phone || '';
    document.getElementById('p-address').value = user.address || '';
    document.getElementById('p-city').value = user.city || '';
    document.getElementById('p-state').value = user.state || '';
    document.getElementById('p-postal').value = user.postal_code || '';

    // Render orders
    const ordersBox = document.getElementById('orders-container');
    if (!orders.length) {
      ordersBox.innerHTML = `
        <div class="empty-state">
          <h3>No Orders Yet</h3>
          <p>When you place an order, you can track its framing progress and delivery status right here.</p>
          <a href="products.html" class="btn btn-primary btn-sm">Shop Frames</a>
        </div>
      `;
    } else {
      ordersBox.innerHTML = orders
        .map(
          (order) => `
          <article class="order-card">
            <div class="order-card-head">
              <div>
                <strong style="font-size:0.95rem;">${window.VRUI.escapeHtml(order.order_number)}</strong>
                <div class="text-muted" style="font-size:0.78rem;">Placed on ${window.VRUI.formatDate(order.created_at)} &middot; ${window.VRUI.escapeHtml(order.payment_method)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:14px;">
                <span class="badge ${window.VRUI.statusBadgeClass(order.status)}">${window.VRUI.escapeHtml(order.status)}</span>
                <strong style="font-size:1.05rem;">${window.VRUI.formatINR(order.total)}</strong>
              </div>
            </div>
            <div class="order-card-items">
              ${(order.items || [])
                .map(
                  (item) => `
                  <div class="order-mini-item">
                    <img src="${window.VRUI.escapeHtml(item.product_image || 'images/cat-photo-frames.jpg')}" alt="${window.VRUI.escapeHtml(item.product_name)}" />
                    <div style="flex:1;">
                      <strong>${window.VRUI.escapeHtml(item.product_name)}</strong>
                      <div class="text-muted" style="font-size:0.78rem;">Size: ${window.VRUI.escapeHtml(item.selected_size)} &middot; Qty: ${item.quantity}</div>
                    </div>
                    <strong>${window.VRUI.formatINR(item.line_total)}</strong>
                  </div>
                `
                )
                .join('')}
            </div>
          </article>
        `
        )
        .join('');
    }
  } catch (err) {
    if (err.status === 401) {
      window.VRAPI.clearSession();
      window.location.href = 'login.html?next=dashboard.html';
      return;
    }
    window.VRUI.showToast(err.message, 'error');
  }

  // Update Profile
  document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('profile-alert');
    alertBox.innerHTML = '';

    try {
      const res = await window.VRAPI.updateProfile({
        fullName: document.getElementById('p-name').value.trim(),
        phone: document.getElementById('p-phone').value.trim(),
        address: document.getElementById('p-address').value.trim(),
        city: document.getElementById('p-city').value.trim(),
        state: document.getElementById('p-state').value.trim(),
        postalCode: document.getElementById('p-postal').value.trim(),
      });
      window.VRAPI.setSession(null, res.data.user);
      alertBox.innerHTML = '<div class="alert alert-success">Profile updated successfully.</div>';
      window.VRUI.showToast('Profile saved.', 'success');
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${window.VRUI.escapeHtml(err.message)}</div>`;
    }
  });

  // Update Password
  document.getElementById('password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('pw-alert');
    alertBox.innerHTML = '';

    const currentPassword = document.getElementById('pw-current').value;
    const newPassword = document.getElementById('pw-new').value;
    const confirm = document.getElementById('pw-confirm').value;

    if (newPassword.length < 6) {
      alertBox.innerHTML = '<div class="alert alert-error">New password must be at least 6 characters.</div>';
      return;
    }
    if (newPassword !== confirm) {
      alertBox.innerHTML = '<div class="alert alert-error">New passwords do not match.</div>';
      return;
    }

    try {
      await window.VRAPI.changePassword({ currentPassword, newPassword });
      alertBox.innerHTML = '<div class="alert alert-success">Password changed successfully.</div>';
      e.target.reset();
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${window.VRUI.escapeHtml(err.message)}</div>`;
    }
  });
});
