/* ============================================================
   VR Frames — Shopping Cart Page
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('cart-root');

  if (!window.VRAPI.getToken()) {
    root.innerHTML = `
      <div class="empty-state">
        <h3>Sign In to View Your Cart</h3>
        <p>Your VR Frames shopping bag is securely synced to your account so you never lose your curated selections.</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <a href="login.html?next=cart.html" class="btn btn-primary">Sign In</a>
          <a href="register.html" class="btn btn-outline">Create Account</a>
        </div>
      </div>
    `;
    return;
  }

  function renderCart(cart) {
    const items = cart?.items || [];
    const summary = cart?.summary || {};
    window.VRUI.updateCartBadge(summary.itemCount || 0);

    if (!items.length) {
      root.innerHTML = `
        <div class="empty-state">
          <h3>Your Cart Is Empty</h3>
          <p>Explore our curated black, ivory, walnut, and champagne-gold frames to find your centerpiece.</p>
          <a href="products.html" class="btn btn-primary">Shop All Frames</a>
        </div>
      `;
      return;
    }

    const threshold = Number(summary.freeShippingThreshold) || 2500;
    const pct = Math.min(100, Math.round((Number(summary.subtotal) / threshold) * 100));

    root.innerHTML = `
      <div class="commerce-layout">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <strong style="font-size:0.86rem;letter-spacing:0.1em;text-transform:uppercase;">${summary.itemCount} Item${summary.itemCount === 1 ? '' : 's'}</strong>
            <button type="button" class="btn btn-ghost btn-sm" id="clear-cart-btn">Clear Cart</button>
          </div>
          <div class="cart-list">
            ${items
              .map(
                (item) => `
                <article class="cart-item" data-item-id="${item.id}">
                  <a href="product-details.html?id=${item.product_id}">
                    <img src="${window.VRUI.escapeHtml(item.image_url)}" alt="${window.VRUI.escapeHtml(item.name)}" />
                  </a>
                  <div>
                    <a href="product-details.html?id=${item.product_id}">
                      <h3>${window.VRUI.escapeHtml(item.name)}</h3>
                    </a>
                    <div class="cart-item-meta">
                      ${window.VRUI.escapeHtml(item.category_name)} &middot; Size: <strong>${window.VRUI.escapeHtml(item.selected_size)}</strong><br />
                      Unit price: ${window.VRUI.formatINR(item.price)}
                    </div>
                    <div class="qty-stepper" style="width:fit-content;">
                      <button type="button" class="js-qty-dec" data-id="${item.id}" data-qty="${item.quantity}" aria-label="Decrease">&minus;</button>
                      <input type="text" value="${item.quantity}" readonly aria-label="Quantity" />
                      <button type="button" class="js-qty-inc" data-id="${item.id}" data-qty="${item.quantity}" data-stock="${item.stock}" aria-label="Increase">+</button>
                    </div>
                  </div>
                  <div class="cart-item-right">
                    <strong style="font-size:1.1rem;">${window.VRUI.formatINR(item.line_total)}</strong>
                    <button type="button" class="remove-link js-remove-item" data-id="${item.id}">Remove</button>
                  </div>
                </article>
              `
              )
              .join('')}
          </div>
        </div>

        <aside class="summary-card">
          <h2>Order Summary</h2>
          <div class="shipping-progress">
            ${
              summary.amountForFreeShipping > 0
                ? `Add <strong>${window.VRUI.formatINR(summary.amountForFreeShipping)}</strong> more for <strong>Free Insured Shipping</strong>`
                : `&#10003; You unlocked <strong>Free Insured Pan-India Shipping!</strong>`
            }
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%;"></div>
            </div>
          </div>

          <div class="summary-row">
            <span>Subtotal</span>
            <span>${window.VRUI.formatINR(summary.subtotal)}</span>
          </div>
          <div class="summary-row">
            <span>Insured Shipping</span>
            <span>${summary.shippingFee === 0 ? '<strong class="text-gold">FREE</strong>' : window.VRUI.formatINR(summary.shippingFee)}</span>
          </div>
          <div class="summary-row">
            <span>Estimated GST (12%)</span>
            <span>${window.VRUI.formatINR(summary.tax)}</span>
          </div>
          <div class="summary-row total">
            <span>Total</span>
            <span>${window.VRUI.formatINR(summary.total)}</span>
          </div>

          <a href="checkout.html" class="btn btn-gold btn-block btn-lg mt-2">Proceed to Checkout</a>
          <a href="products.html" class="btn btn-ghost btn-block mt-1">Continue Shopping</a>
        </aside>
      </div>
    `;

    root.querySelectorAll('.js-qty-dec').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextQty = Number(btn.dataset.qty) - 1;
        if (nextQty <= 0) {
          removeItem(Number(btn.dataset.id));
        } else {
          updateQty(Number(btn.dataset.id), nextQty);
        }
      });
    });

    root.querySelectorAll('.js-qty-inc').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextQty = Number(btn.dataset.qty) + 1;
        const stock = Number(btn.dataset.stock);
        if (nextQty > stock) {
          window.VRUI.showToast(`Only ${stock} unit(s) available in stock.`, 'error');
          return;
        }
        updateQty(Number(btn.dataset.id), nextQty);
      });
    });

    root.querySelectorAll('.js-remove-item').forEach((btn) => {
      btn.addEventListener('click', () => removeItem(Number(btn.dataset.id)));
    });

    document.getElementById('clear-cart-btn')?.addEventListener('click', async () => {
      if (!confirm('Remove all items from your shopping cart?')) return;
      try {
        const res = await window.VRAPI.clearCart();
        renderCart(res.data);
        window.VRUI.showToast('Cart cleared.', 'success');
      } catch (err) {
        window.VRUI.showToast(err.message, 'error');
      }
    });
  }

  async function updateQty(itemId, quantity) {
    try {
      const res = await window.VRAPI.updateCartItem(itemId, quantity);
      renderCart(res.data);
    } catch (err) {
      window.VRUI.showToast(err.message, 'error');
    }
  }

  async function removeItem(itemId) {
    try {
      const res = await window.VRAPI.removeCartItem(itemId);
      renderCart(res.data);
      window.VRUI.showToast('Item removed from cart.', 'success');
    } catch (err) {
      window.VRUI.showToast(err.message, 'error');
    }
  }

  async function loadCart() {
    try {
      const res = await window.VRAPI.getCart();
      renderCart(res.data);
    } catch (err) {
      root.innerHTML = `<div class="alert alert-error">${window.VRUI.escapeHtml(err.message)}</div>`;
    }
  }

  loadCart();
});
