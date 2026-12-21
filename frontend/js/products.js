/* ============================================================
   VR Frames — Products Catalog (Search, Filter, Sort)
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.getElementById('catalog-grid');
  const searchInput = document.getElementById('search-input');
  const categorySelect = document.getElementById('category-select');
  const sortSelect = document.getElementById('sort-select');
  const resetBtn = document.getElementById('reset-filters-btn');
  const chipsContainer = document.getElementById('category-chips');
  const resultsCount = document.getElementById('results-count');
  const activeFilterLabel = document.getElementById('active-filter-label');
  const heading = document.getElementById('catalog-heading');
  const description = document.getElementById('catalog-description');

  const urlParams = new URLSearchParams(window.location.search);
  const state = {
    category: urlParams.get('category') || '',
    search: urlParams.get('search') || '',
    sort: urlParams.get('sort') || 'featured',
  };

  let categories = [];
  let debounceTimer = null;

  if (searchInput) searchInput.value = state.search;
  if (sortSelect) sortSelect.value = state.sort;

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.category) params.set('category', state.category);
    if (state.search) params.set('search', state.search);
    if (state.sort && state.sort !== 'featured') params.set('sort', state.sort);
    const qs = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }

  function renderChips() {
    if (!chipsContainer) return;
    const allChip = `<button type="button" class="filter-chip ${!state.category ? 'active' : ''}" data-slug="">All Frames</button>`;
    const catChips = categories
      .map(
        (cat) => `
        <button type="button" class="filter-chip ${state.category === cat.slug ? 'active' : ''}" data-slug="${window.VRUI.escapeHtml(cat.slug)}">
          ${window.VRUI.escapeHtml(cat.name)}
        </button>`
      )
      .join('');
    chipsContainer.innerHTML = allChip + catChips;

    chipsContainer.querySelectorAll('.filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.category = chip.dataset.slug || '';
        categorySelect.value = state.category;
        renderChips();
        updateHeading();
        loadProducts();
      });
    });
  }

  function updateHeading() {
    const match = categories.find((c) => c.slug === state.category);
    if (match) {
      heading.textContent = match.name;
      description.textContent = match.description || 'Curated designs crafted to order.';
    } else {
      heading.textContent = 'All Frame Collections';
      description.textContent =
        'Timeless silhouettes crafted in matte black, solid timber, ivory lacquer, and brushed champagne gold.';
    }
  }

  async function loadCategories() {
    try {
      const res = await window.VRAPI.getCategories();
      categories = res?.data?.categories || [];
      categorySelect.innerHTML =
        '<option value="">All Categories</option>' +
        categories
          .map(
            (cat) =>
              `<option value="${window.VRUI.escapeHtml(cat.slug)}">${window.VRUI.escapeHtml(cat.name)} (${cat.product_count})</option>`
          )
          .join('');
      categorySelect.value = state.category;
      renderChips();
      updateHeading();
    } catch {
      chipsContainer.innerHTML = '';
    }
  }

  async function loadProducts() {
    syncUrl();
    grid.innerHTML = window.VRUI.renderSkeletonCards(8);
    resultsCount.textContent = 'Updating results...';

    try {
      const res = await window.VRAPI.getProducts({
        category: state.category,
        search: state.search,
        sort: state.sort,
        limit: 48,
      });

      const products = res?.data?.products || [];
      const total = res?.data?.pagination?.total ?? products.length;

      resultsCount.textContent = `Showing ${products.length} of ${total} frame${total === 1 ? '' : 's'}`;
      const tags = [];
      if (state.category) {
        const match = categories.find((c) => c.slug === state.category);
        tags.push(match ? match.name : state.category);
      }
      if (state.search) tags.push(`"${state.search}"`);
      activeFilterLabel.textContent = tags.length ? `Filtered by: ${tags.join(' · ')}` : '';

      if (!products.length) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <h3>No frames matched your filters</h3>
            <p>Try a different search term or clear your active category filter to explore all designs.</p>
            <button type="button" class="btn btn-primary btn-sm" id="empty-reset-btn">Show All Frames</button>
          </div>
        `;
        document.getElementById('empty-reset-btn')?.addEventListener('click', resetFilters);
        return;
      }

      grid.innerHTML = products.map(window.VRUI.renderProductCard).join('');
      window.VRUI.bindQuickAddButtons(grid);
    } catch (err) {
      resultsCount.textContent = 'Could not load products';
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <h3>Connection Issue</h3>
          <p>${window.VRUI.escapeHtml(err.message || 'Unable to connect to VR Frames API.')}</p>
        </div>
      `;
    }
  }

  function resetFilters() {
    state.category = '';
    state.search = '';
    state.sort = 'featured';
    searchInput.value = '';
    categorySelect.value = '';
    sortSelect.value = 'featured';
    renderChips();
    updateHeading();
    loadProducts();
  }

  searchInput?.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.search = searchInput.value.trim();
      loadProducts();
    }, 280);
  });

  categorySelect?.addEventListener('change', () => {
    state.category = categorySelect.value;
    renderChips();
    updateHeading();
    loadProducts();
  });

  sortSelect?.addEventListener('change', () => {
    state.sort = sortSelect.value;
    loadProducts();
  });

  resetBtn?.addEventListener('click', resetFilters);

  if (window.location.hash === '#search') {
    searchInput?.focus();
  }

  await loadCategories();
  await loadProducts();
});
