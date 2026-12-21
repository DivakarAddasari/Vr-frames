/* ============================================================
   VR Frames — Product Details Page
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('product-details-container');
  const breadcrumb = document.getElementById('details-breadcrumb');
  const relatedGrid = document.getElementById('related-grid');

  const id = new URLSearchParams(window.location.search).get('id');
  if (!id || !/^\d+$/.test(id)) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Product Not Found</h3>
        <p>The frame you requested could not be found.</p>
        <a href="products.html" class="btn btn-primary btn-sm">Browse All Frames</a>
      </div>`;
    return;
  }

  try {
    const res = await window.VRAPI.getProduct(id);
    const product = res?.data?.product;
    const related = res?.data?.related || [];

    if (!product) {
      throw new Error('Product not found.');
    }

    document.title = `${product.name} — VR Frames`;
    breadcrumb.innerHTML = `
      <a href="index.html" style="color:var(--text-muted);">Home</a> <span>/</span>
      <a href="products.html?category=${encodeURIComponent(product.category_slug)}" style="color:var(--text-muted);">${window.VRUI.escapeHtml(product.category_name)}</a> <span>/</span>
      <span style="color:var(--text);">${window.VRUI.escapeHtml(product.name)}</span>
    `;

    const sizes = String(product.size_options || '8x10 in')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    let selectedSize = sizes[0] || '8x10 in';
    const maxQty = Math.min(Math.max(Number(product.stock) || 0, 0), 20);
    const compare = Number(product.compare_at_price);
    const price = Number(product.price);
    const discountPct = compare > price ? Math.round(((compare - price) / compare) * 100) : 0;

    container.innerHTML = `
      <div class="details-layout">
        <div class="details-gallery">
          <div class="product-badges">
            ${product.is_featured ? '<span class="badge badge-gold">Featured</span>' : ''}
            ${discountPct > 0 ? `<span class="badge badge-sale">Save ${discountPct}%</span>` : ''}
          </div>
          <img src="${window.VRUI.escapeHtml(product.image_url)}" alt="${window.VRUI.escapeHtml(product.name)}" />
        </div>

        <div class="details-info">
          <span class="eyebrow">${window.VRUI.escapeHtml(product.category_name)}</span>
          <h1>${window.VRUI.escapeHtml(product.name)}</h1>

          <div>
            ${
              product.stock > 0
                ? `<span class="badge badge-success">In Stock (${product.stock} ready)</span>`
                : `<span class="badge badge-danger">Out of Stock</span>`
            }
          </div>

          <div class="details-price-row">
            <span class="details-price">${window.VRUI.formatINR(price)}</span>
            ${compare > price ? `<span class="price-compare" style="font-size:1.1rem;">${window.VRUI.formatINR(compare)}</span>` : ''}
            <span class="text-muted" style="font-size:0.8rem;">Inclusive of quality packaging</span>
          </div>

          <p style="color:var(--text-muted);font-size:0.97rem;margin-bottom:24px;">${window.VRUI.escapeHtml(product.description)}</p>

          <div class="form-group">
            <label class="form-label">Select Size</label>
            <div class="size-options" id="size-picker">
              ${sizes
                .map(
                  (size, idx) =>
                    `<button type="button" class="size-btn ${idx === 0 ? 'active' : ''}" data-size="${window.VRUI.escapeHtml(size)}">${window.VRUI.escapeHtml(size)}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="form-group" style="margin-top:20px;">
            <label class="form-label" for="detail-qty">Quantity</label>
            <div class="qty-stepper" style="width:fit-content;">
              <button type="button" id="qty-minus" aria-label="Decrease quantity">&minus;</button>
              <input type="number" id="detail-qty" value="1" min="1" max="${maxQty || 1}" readonly />
              <button type="button" id="qty-plus" aria-label="Increase quantity">+</button>
            </div>
          </div>

          <div class="details-actions">
            <button type="button" class="btn btn-primary btn-lg" id="add-to-cart-btn" ${product.stock === 0 ? 'disabled' : ''}>
              ${product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <button type="button" class="btn btn-gold btn-lg" id="buy-now-btn" ${product.stock === 0 ? 'disabled' : ''}>
              Buy Now
            </button>
          </div>

          <table class="spec-table" aria-label="Frame specifications">
            <tr><th>Category</th><td>${window.VRUI.escapeHtml(product.category_name)}</td></tr>
            <tr><th>Material &amp; Glazing</th><td>${window.VRUI.escapeHtml(product.material || 'Solid Hardwood & Archival Glass')}</td></tr>
            <tr><th>Finish / Colour</th><td>${window.VRUI.escapeHtml(product.color || 'Matte Black & Gold')}</td></tr>
            <tr><th>Available Sizes</th><td>${window.VRUI.escapeHtml(sizes.join(' · '))}</td></tr>
            <tr><th>Dispatch</th><td>Ships insured within 48 hours</td></tr>
          </table>
        </div>
      </div>
    `;

    const qtyInput = document.getElementById('detail-qty');
    document.getElementById('size-picker').querySelectorAll('.size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#size-picker .size-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedSize = btn.dataset.size;
      });
    });

    document.getElementById('qty-minus')?.addEventListener('click', () => {
      const next = Math.max(1, Number(qtyInput.value) - 1);
      qtyInput.value = String(next);
    });
    document.getElementById('qty-plus')?.addEventListener('click', () => {
      const next = Math.min(maxQty || 1, Number(qtyInput.value) + 1);
      qtyInput.value = String(next);
    });

    async function addItemAndMaybeCheckout(redirectToCheckout = false) {
      if (!window.VRAPI.getToken()) {
        window.VRUI.showToast('Please log in to add frames to your cart.', 'info');
        const next = encodeURIComponent(`product-details.html?id=${product.id}`);
        setTimeout(() => {
          window.location.href = `login.html?next=${next}`;
        }, 650);
        return;
      }

      const qty = Number(qtyInput.value) || 1;
      const btn = redirectToCheckout
        ? document.getElementById('buy-now-btn')
        : document.getElementById('add-to-cart-btn');
      btn.disabled = true;

      try {
        const cartRes = await window.VRAPI.addToCart(product.id, qty, selectedSize);
        window.VRUI.updateCartBadge(cartRes?.data?.summary?.itemCount || 0);
        window.VRUI.showToast(cartRes.message || 'Added to cart!', 'success');
        if (redirectToCheckout) {
          window.location.href = 'checkout.html';
        }
      } catch (err) {
        window.VRUI.showToast(err.message || 'Unable to add item.', 'error');
      } finally {
        btn.disabled = false;
      }
    }

    document.getElementById('add-to-cart-btn')?.addEventListener('click', () => addItemAndMaybeCheckout(false));
    document.getElementById('buy-now-btn')?.addEventListener('click', () => addItemAndMaybeCheckout(true));

    if (related.length) {
      relatedGrid.innerHTML = related.map(window.VRUI.renderProductCard).join('');
      window.VRUI.bindQuickAddButtons(relatedGrid);
    } else {
      relatedGrid.innerHTML = '<p class="text-muted">Explore our full catalog for more curated designs.</p>';
    }
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Unable to Load Frame</h3>
        <p>${window.VRUI.escapeHtml(err.message || 'This product may no longer be available.')}</p>
        <a href="products.html" class="btn btn-primary btn-sm">Back to Catalog</a>
      </div>`;
  }
});
