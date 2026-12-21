/* ============================================================
   VR Frames — Home Page Loader
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const catGrid = document.getElementById('home-categories');
  const featuredGrid = document.getElementById('home-featured');

  if (featuredGrid) {
    featuredGrid.innerHTML = window.VRUI.renderSkeletonCards(8);
  }

  try {
    const [catRes, prodRes] = await Promise.all([
      window.VRAPI.getCategories(),
      window.VRAPI.getProducts({ featured: 'true', limit: 8 }),
    ]);

    const categories = catRes?.data?.categories || [];
    if (catGrid) {
      if (categories.length === 0) {
        catGrid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><h3>Collections loading soon</h3><p>Run <code>npm run db:init</code> to seed VR Frames categories.</p></div>';
      } else {
        catGrid.innerHTML = categories
          .map(
            (cat) => `
            <a href="products.html?category=${encodeURIComponent(cat.slug)}" class="category-card">
              <img src="${window.VRUI.escapeHtml(cat.image_url || 'images/cat-photo-frames.jpg')}" alt="${window.VRUI.escapeHtml(cat.name)}" loading="lazy" />
              <div class="category-card-body">
                <h3>${window.VRUI.escapeHtml(cat.name)}</h3>
                <span>${Number(cat.product_count) || 0} Designs &rarr;</span>
              </div>
            </a>
          `
          )
          .join('');
      }
    }

    const featured = prodRes?.data?.products || [];
    if (featuredGrid) {
      if (featured.length === 0) {
        featuredGrid.innerHTML =
          '<div class="empty-state" style="grid-column:1/-1;"><h3>No featured frames found</h3><p>Connect MySQL and seed sample data to browse products.</p></div>';
      } else {
        featuredGrid.innerHTML = featured.map(window.VRUI.renderProductCard).join('');
        window.VRUI.bindQuickAddButtons(featuredGrid);
      }
    }
  } catch (err) {
    if (featuredGrid) {
      featuredGrid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <h3>Storefront Unable to Reach Database</h3>
          <p>${window.VRUI.escapeHtml(err.message || 'Please ensure the Express backend and MySQL database are running.')}</p>
          <a href="products.html" class="btn btn-outline btn-sm">Try Catalog Page</a>
        </div>`;
    }
  }
});
