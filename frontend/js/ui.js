/* ============================================================
   VR Frames — Shared UI Shell (Navbar, Footer, Cards, Toasts)
   ============================================================ */

(function () {
  const NAV_ITEMS = [
    { href: 'index.html', label: 'Home' },
    { href: 'products.html', label: 'Frames' },
    { href: 'about.html', label: 'About' },
    { href: 'contact.html', label: 'Contact' },
  ];

  function currentPage() {
    const file = window.location.pathname.split('/').pop();
    return file || 'index.html';
  }

  function formatINR(amount) {
    const num = Number(amount) || 0;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  function statusBadgeClass(status) {
    switch (String(status).toLowerCase()) {
      case 'delivered':
      case 'replied':
        return 'badge-success';
      case 'shipped':
      case 'confirmed':
      case 'read':
        return 'badge-info';
      case 'processing':
      case 'pending':
      case 'unread':
        return 'badge-warning';
      case 'cancelled':
        return 'badge-danger';
      default:
        return 'badge-dark';
    }
  }

  function ensureToastContainer() {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = 'info') {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span>${escapeHtml(message)}</span>
      <button type="button" aria-label="Dismiss" style="color:#dfc16e;font-size:1.1rem;line-height:1;">&times;</button>
    `;
    toast.querySelector('button').addEventListener('click', () => toast.remove());
    container.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 3600);
  }

  function updateCartBadge(count) {
    const badges = document.querySelectorAll('.js-cart-count');
    badges.forEach((badge) => {
      const safe = Math.max(0, Number(count) || 0);
      badge.textContent = safe > 99 ? '99+' : String(safe);
      badge.classList.toggle('empty', safe === 0);
    });
  }

  async function refreshCartCount() {
    if (!window.VRAPI.getToken()) {
      updateCartBadge(0);
      return 0;
    }
    try {
      const res = await window.VRAPI.getCart();
      const count = res?.data?.summary?.itemCount || 0;
      updateCartBadge(count);
      return count;
    } catch {
      updateCartBadge(0);
      return 0;
    }
  }

  function renderHeader() {
    const slot = document.getElementById('site-header');
    if (!slot) return;

    const active = currentPage();
    const user = window.VRAPI.getStoredUser();
    const initials = user?.full_name
      ? user.full_name
          .split(' ')
          .slice(0, 2)
          .map((p) => p[0])
          .join('')
          .toUpperCase()
      : 'VR';

    const authDesktop = user
      ? `
        <a class="user-menu-btn" href="${user.role === 'admin' ? 'admin.html' : 'dashboard.html'}" title="Open dashboard">
          <span class="user-avatar">${escapeHtml(initials)}</span>
          <span>${escapeHtml(user.full_name.split(' ')[0])}</span>
        </a>
        ${user.role === 'admin' ? '<a class="btn btn-sm btn-gold" href="admin.html">Admin</a>' : ''}
        <button type="button" class="btn btn-sm btn-ghost js-logout-btn">Logout</button>
      `
      : `
        <a class="btn btn-sm btn-ghost" href="login.html">Login</a>
        <a class="btn btn-sm btn-primary" href="register.html">Register</a>
      `;

    const authMobile = user
      ? `
        <a href="dashboard.html">My Dashboard</a>
        ${user.role === 'admin' ? '<a href="admin.html">Admin Dashboard</a>' : ''}
        <button type="button" class="btn btn-outline btn-block mt-2 js-logout-btn">Logout</button>
      `
      : `
        <div style="display:grid;gap:10px;margin-top:12px;">
          <a class="btn btn-primary btn-block" href="login.html">Login</a>
          <a class="btn btn-outline btn-block" href="register.html">Create Account</a>
        </div>
      `;

    slot.innerHTML = `
      <div class="announcement-bar">
        Complimentary Pan-India Insured Shipping on Orders Above ₹2,500 &nbsp;✦&nbsp; Bespoke Sizes Handcrafted to Order
      </div>
      <header class="site-header" id="sticky-header">
        <div class="container nav-inner">
          <a href="index.html" class="brand-logo" aria-label="VR Frames Home">
            <span class="brand-mark">VR</span>
            <span class="brand-text">
              <strong>VR Frames</strong>
              <span>Gallery Atelier</span>
            </span>
          </a>

          <nav class="nav-links" aria-label="Primary">
            ${NAV_ITEMS.map(
              (item) =>
                `<a href="${item.href}" class="nav-link ${active === item.href ? 'active' : ''}">${item.label}</a>`
            ).join('')}
          </nav>

          <div class="nav-actions">
            <a href="products.html#search" class="icon-btn" aria-label="Search frames" title="Search frames">
              <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><line x1="16.65" y1="16.65" x2="21" y2="21"></line></svg>
            </a>
            <a href="cart.html" class="icon-btn" aria-label="Shopping cart" title="Shopping cart">
              <svg viewBox="0 0 24 24"><path d="M6 6h15l-1.5 9h-12z"></path><path d="M6 6l-1.5-3H2"></path><circle cx="9" cy="20" r="1.4"></circle><circle cx="18" cy="20" r="1.4"></circle></svg>
              <span class="cart-badge empty js-cart-count">0</span>
            </a>
            <div class="nav-auth-group">${authDesktop}</div>
            <button type="button" class="mobile-toggle" id="mobile-menu-open" aria-label="Open menu">
              <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
          </div>
        </div>
      </header>

      <div class="mobile-drawer" id="mobile-drawer" aria-hidden="true">
        <div class="mobile-drawer-backdrop" id="mobile-menu-close-bg"></div>
        <div class="mobile-drawer-panel">
          <div class="mobile-drawer-head">
            <span class="brand-text"><strong>VR Frames</strong><span>Gallery Atelier</span></span>
            <button type="button" id="mobile-menu-close" aria-label="Close menu" style="font-size:1.6rem;">&times;</button>
          </div>
          <nav class="mobile-nav-list">
            ${NAV_ITEMS.map(
              (item) => `<a href="${item.href}" class="${active === item.href ? 'active' : ''}">${item.label}</a>`
            ).join('')}
            <a href="cart.html">Shopping Cart (<span class="js-cart-count">0</span>)</a>
            ${authMobile}
          </nav>
        </div>
      </div>
    `;

    // Bind scroll shadow
    const sticky = document.getElementById('sticky-header');
    window.addEventListener('scroll', () => {
      if (sticky) sticky.classList.toggle('scrolled', window.scrollY > 12);
    });

    // Bind mobile drawer
    const drawer = document.getElementById('mobile-drawer');
    const toggleDrawer = (open) => {
      drawer.classList.toggle('open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    document.getElementById('mobile-menu-open')?.addEventListener('click', () => toggleDrawer(true));
    document.getElementById('mobile-menu-close')?.addEventListener('click', () => toggleDrawer(false));
    document.getElementById('mobile-menu-close-bg')?.addEventListener('click', () => toggleDrawer(false));

    // Bind logout buttons
    document.querySelectorAll('.js-logout-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.VRAPI.clearSession();
        showToast('You have been logged out.', 'success');
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 450);
      });
    });
  }

  function renderFooter() {
    const slot = document.getElementById('site-footer');
    if (!slot) return;

    slot.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-brand">
              <a href="index.html" class="brand-logo">
                <span class="brand-mark">VR</span>
                <span class="brand-text">
                  <strong>VR Frames</strong>
                  <span>Gallery Atelier</span>
                </span>
              </a>
              <p>Handcrafted museum-grade photo frames designed in black, ivory, solid timber, and champagne gold to preserve life's finest moments.</p>
            </div>

            <div>
              <h4 class="footer-title">Collections</h4>
              <ul class="footer-links">
                <li><a href="products.html?category=photo-frames">Photo Frames</a></li>
                <li><a href="products.html?category=wall-frames">Wall Frames</a></li>
                <li><a href="products.html?category=wedding-frames">Wedding Frames</a></li>
                <li><a href="products.html?category=collage-frames">Collage Frames</a></li>
                <li><a href="products.html?category=premium-frames">Premium Frames</a></li>
              </ul>
            </div>

            <div>
              <h4 class="footer-title">Company</h4>
              <ul class="footer-links">
                <li><a href="about.html">About VR Frames</a></li>
                <li><a href="products.html">Shop All Frames</a></li>
                <li><a href="contact.html">Contact &amp; Custom Orders</a></li>
                <li><a href="dashboard.html">Track Your Order</a></li>
                <li><a href="login.html">Account Sign In</a></li>
              </ul>
            </div>

            <div>
              <h4 class="footer-title">Atelier Concierge</h4>
              <ul class="footer-contact">
                <li>42 Atelier Row, Indiranagar<br />Bengaluru, Karnataka 560038</li>
                <li><a href="mailto:hello@vrframes.com">hello@vrframes.com</a></li>
                <li><a href="tel:+919876543210">+91 98765 43210</a></li>
                <li>Mon – Sat: 10:00 AM – 7:30 PM IST</li>
              </ul>
            </div>
          </div>

          <div class="footer-bottom">
            <span>&copy; ${new Date().getFullYear()} VR Frames Atelier. All rights reserved.</span>
            <span>Crafted with Archival Glass &amp; Solid Hardwood</span>
          </div>
        </div>
      </footer>
    `;
  }

  function renderProductCard(product) {
    const compare = Number(product.compare_at_price);
    const price = Number(product.price);
    const discountPct =
      compare && compare > price ? Math.round(((compare - price) / compare) * 100) : 0;

    return `
      <article class="product-card">
        <a href="product-details.html?id=${product.id}" class="product-card-media">
          <div class="product-badges">
            ${product.is_featured ? '<span class="badge badge-gold">Featured</span>' : ''}
            ${discountPct > 0 ? `<span class="badge badge-sale">-${discountPct}%</span>` : ''}
            ${Number(product.stock) === 0 ? '<span class="badge badge-dark">Out of Stock</span>' : ''}
          </div>
          <img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}" loading="lazy" />
        </a>
        <div class="product-card-body">
          <span class="product-card-cat">${escapeHtml(product.category_name || 'Frame')}</span>
          <a href="product-details.html?id=${product.id}" class="product-card-title">${escapeHtml(product.name)}</a>
          <p class="product-card-meta">${escapeHtml(product.color || 'Classic Finish')} &middot; ${escapeHtml((product.size_options || '').split(',')[0] || 'Standard')}</p>
          <div class="product-card-footer">
            <div class="price-group">
              <span class="price">${formatINR(price)}</span>
              ${discountPct > 0 ? `<span class="price-compare">${formatINR(compare)}</span>` : ''}
            </div>
            <button
              type="button"
              class="quick-add-btn js-quick-add"
              data-product-id="${product.id}"
              data-product-size="${escapeHtml((product.size_options || '').split(',')[0]?.trim() || '8x10 in')}"
              title="Add to cart"
              aria-label="Add ${escapeHtml(product.name)} to cart"
              ${Number(product.stock) === 0 ? 'disabled' : ''}
            >
              <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  async function handleQuickAdd(button) {
    if (!window.VRAPI.getToken()) {
      showToast('Please log in to add frames to your cart.', 'info');
      const next = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
      setTimeout(() => {
        window.location.href = `login.html?next=${next}`;
      }, 650);
      return;
    }

    const productId = Number(button.dataset.productId);
    const size = button.dataset.productSize || '';
    button.disabled = true;

    try {
      const res = await window.VRAPI.addToCart(productId, 1, size);
      updateCartBadge(res?.data?.summary?.itemCount || 0);
      showToast(res.message || 'Added to cart!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not add item to cart.', 'error');
    } finally {
      button.disabled = false;
    }
  }

  function bindQuickAddButtons(root = document) {
    root.querySelectorAll('.js-quick-add').forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        handleQuickAdd(btn);
      });
    });
  }

  function setupScrollReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!els.length || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => observer.observe(el));
  }

  function renderSkeletonCards(count = 4) {
    return Array.from({ length: count })
      .map(
        () => `
        <div class="product-card" aria-hidden="true">
          <div class="skeleton" style="aspect-ratio:1/1;width:100%;"></div>
          <div class="product-card-body">
            <div class="skeleton" style="height:12px;width:45%;margin-bottom:10px;"></div>
            <div class="skeleton" style="height:20px;width:88%;margin-bottom:8px;"></div>
            <div class="skeleton" style="height:14px;width:62%;margin-bottom:16px;"></div>
            <div class="skeleton" style="height:26px;width:50%;"></div>
          </div>
        </div>
      `
      )
      .join('');
  }

  function initShell() {
    renderHeader();
    renderFooter();
    refreshCartCount();
    setupScrollReveal();
  }

  window.VRUI = {
    formatINR,
    escapeHtml,
    formatDate,
    statusBadgeClass,
    showToast,
    updateCartBadge,
    refreshCartCount,
    renderProductCard,
    bindQuickAddButtons,
    renderSkeletonCards,
    initShell,
  };

  document.addEventListener('DOMContentLoaded', initShell);
})();
