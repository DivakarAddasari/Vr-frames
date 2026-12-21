/* ============================================================
   VR Frames — Checkout Page & Order Placement
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('checkout-root');

  if (!window.VRAPI.getToken()) {
    window.VRUI.showToast('Please log in to complete checkout.', 'info');
    window.location.href = 'login.html?next=checkout.html';
    return;
  }

  try {
    const [meRes, cartRes] = await Promise.all([window.VRAPI.getMe(), window.VRAPI.getCart()]);
    const user = meRes?.data?.user || {};
    const cart = cartRes?.data || { items: [], summary: {} };

    if (!cart.items.length) {
      root.innerHTML = `
        <div class="empty-state">
          <h3>Your Cart Is Empty</h3>
          <p>Add a frame to your bag before checking out.</p>
          <a href="products.html" class="btn btn-primary">Explore Frames</a>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div id="checkout-alert"></div>
      <div class="commerce-layout">
        <form id="checkout-form" class="panel-card" novalidate>
          <h2 style="font-size:1.85rem;margin-bottom:20px;">Shipping Details</h2>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sh-name">Recipient Name *</label>
              <input type="text" id="sh-name" class="form-control" value="${window.VRUI.escapeHtml(user.full_name || '')}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="sh-email">Email Address *</label>
              <input type="email" id="sh-email" class="form-control" value="${window.VRUI.escapeHtml(user.email || '')}" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="sh-phone">Mobile Number *</label>
            <input type="tel" id="sh-phone" class="form-control" value="${window.VRUI.escapeHtml(user.phone || '')}" placeholder="+91 98765 43210" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="sh-address">Street Address *</label>
            <input type="text" id="sh-address" class="form-control" value="${window.VRUI.escapeHtml(user.address || '')}" placeholder="House / Flat, Street, Landmark" required />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sh-city">City *</label>
              <input type="text" id="sh-city" class="form-control" value="${window.VRUI.escapeHtml(user.city || '')}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="sh-state">State *</label>
              <input type="text" id="sh-state" class="form-control" value="${window.VRUI.escapeHtml(user.state || '')}" required />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sh-postal">PIN / Postal Code *</label>
              <input type="text" id="sh-postal" class="form-control" value="${window.VRUI.escapeHtml(user.postal_code || '')}" placeholder="e.g. 560038" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="sh-notes">Custom Engraving / Notes</label>
              <input type="text" id="sh-notes" class="form-control" placeholder="Optional gift or custom size note" />
            </div>
          </div>

          <div class="form-group mt-2">
            <label class="form-label">Payment Method</label>
            <div class="payment-options">
              <label class="payment-option">
                <input type="radio" name="paymentMethod" value="Cash on Delivery" checked />
                <span><strong>Cash on Delivery</strong> &mdash; Pay securely upon insured arrival</span>
              </label>
              <label class="payment-option">
                <input type="radio" name="paymentMethod" value="UPI / QR" />
                <span><strong>UPI / QR</strong> &mdash; Demo checkout option (no real charge)</span>
              </label>
              <label class="payment-option">
                <input type="radio" name="paymentMethod" value="Credit / Debit Card" />
                <span><strong>Credit / Debit Card</strong> &mdash; Demo checkout option (no real charge)</span>
              </label>
            </div>
          </div>

          <button type="submit" id="place-order-btn" class="btn btn-gold btn-block btn-lg mt-2">
            Place Order &middot; ${window.VRUI.formatINR(cart.summary.total)}
          </button>
        </form>

        <aside class="summary-card">
          <h2>Order Summary</h2>
          <div style="display:grid;gap:12px;margin-bottom:18px;max-height:280px;overflow-y:auto;">
            ${cart.items
              .map(
                (item) => `
                <div class="order-mini-item">
                  <img src="${window.VRUI.escapeHtml(item.image_url)}" alt="${window.VRUI.escapeHtml(item.name)}" />
                  <div style="flex:1;">
                    <div style="font-weight:600;line-height:1.25;">${window.VRUI.escapeHtml(item.name)}</div>
                    <div class="text-muted" style="font-size:0.78rem;">${window.VRUI.escapeHtml(item.selected_size)} &times; ${item.quantity}</div>
                  </div>
                  <strong>${window.VRUI.formatINR(item.line_total)}</strong>
                </div>
              `
              )
              .join('')}
          </div>

          <div class="summary-row"><span>Subtotal</span><span>${window.VRUI.formatINR(cart.summary.subtotal)}</span></div>
          <div class="summary-row"><span>Insured Shipping</span><span>${cart.summary.shippingFee === 0 ? '<strong class="text-gold">FREE</strong>' : window.VRUI.formatINR(cart.summary.shippingFee)}</span></div>
          <div class="summary-row"><span>GST (12%)</span><span>${window.VRUI.formatINR(cart.summary.tax)}</span></div>
          <div class="summary-row total"><span>Total Payable</span><span>${window.VRUI.formatINR(cart.summary.total)}</span></div>
        </aside>
      </div>
    `;

    const form = document.getElementById('checkout-form');
    const alertBox = document.getElementById('checkout-alert');
    const submitBtn = document.getElementById('place-order-btn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.innerHTML = '';

      const paymentMethod = form.querySelector('input[name="paymentMethod"]:checked')?.value || 'Cash on Delivery';
      const payload = {
        shippingName: document.getElementById('sh-name').value.trim(),
        shippingEmail: document.getElementById('sh-email').value.trim(),
        shippingPhone: document.getElementById('sh-phone').value.trim(),
        shippingAddress: document.getElementById('sh-address').value.trim(),
        shippingCity: document.getElementById('sh-city').value.trim(),
        shippingState: document.getElementById('sh-state').value.trim(),
        shippingPostalCode: document.getElementById('sh-postal').value.trim(),
        notes: document.getElementById('sh-notes').value.trim(),
        paymentMethod,
      };

      if (!payload.shippingName || !payload.shippingEmail || !payload.shippingPhone || !payload.shippingAddress || !payload.shippingCity || !payload.shippingState || !payload.shippingPostalCode) {
        alertBox.innerHTML = '<div class="alert alert-error">Please complete all required shipping fields.</div>';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Placing Your Order...';

      try {
        const res = await window.VRAPI.placeOrder(payload);
        const order = res.data.order;
        window.VRUI.updateCartBadge(0);
        window.VRUI.showToast('Order placed successfully!', 'success');

        root.innerHTML = `
          <div class="confirmation-box">
            <div class="confirmation-icon">&#10003;</div>
            <span class="eyebrow">Order Confirmed</span>
            <h2 style="font-size:2.4rem;margin-bottom:10px;">Thank You, ${window.VRUI.escapeHtml(order.shipping_name.split(' ')[0])}!</h2>
            <p class="text-muted mb-2">Your handcrafted VR Frames order has been received and queued at our atelier.</p>
            <div class="alert alert-info" style="display:inline-block;margin:14px auto 24px;">
              Order Number: <strong>${window.VRUI.escapeHtml(order.order_number)}</strong> &nbsp;|&nbsp; Total: <strong>${window.VRUI.formatINR(order.total)}</strong>
            </div>
            <p class="text-muted" style="font-size:0.86rem;margin-bottom:28px;">
              Delivering to: ${window.VRUI.escapeHtml(order.shipping_address)}, ${window.VRUI.escapeHtml(order.shipping_city)}, ${window.VRUI.escapeHtml(order.shipping_state)} - ${window.VRUI.escapeHtml(order.shipping_postal_code)}
            </p>
            <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
              <a href="dashboard.html" class="btn btn-primary">Track My Order</a>
              <a href="products.html" class="btn btn-outline">Continue Shopping</a>
            </div>
          </div>
        `;
      } catch (err) {
        alertBox.innerHTML = `<div class="alert alert-error">${window.VRUI.escapeHtml(err.message)}</div>`;
        submitBtn.disabled = false;
        submitBtn.textContent = `Place Order · ${window.VRUI.formatINR(cart.summary.total)}`;
      }
    });
  } catch (err) {
    root.innerHTML = `<div class="alert alert-error">${window.VRUI.escapeHtml(err.message)}</div>`;
  }
});
