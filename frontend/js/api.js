/* ============================================================
   VR Frames — Shared API Client
   Communicates with the Node.js + Express REST API.
   ============================================================ */

(function () {
  const TOKEN_KEY = 'vr_frames_token';
  const USER_KEY = 'vr_frames_user';

  // When served from Express (http://localhost:5000), API is same-origin "/api".
  // If someone opens an HTML file directly via file://, fall back to localhost:5000.
  const API_BASE =
    window.location.protocol === 'file:' ? 'http://localhost:5000/api' : '/api';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function getStoredUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(token, user) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  async function request(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };

    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = { success: false, message: 'Unexpected response from server.' };
    }

    if (!response.ok) {
      const error = new Error(payload?.message || `Request failed (${response.status})`);
      error.status = response.status;
      error.payload = payload;
      throw error;
    }

    return payload;
  }

  const API = {
    base: API_BASE,
    getToken,
    getStoredUser,
    setSession,
    clearSession,
    request,

    // Auth
    register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
    getMe: () => request('/auth/me'),
    updateProfile: (data) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
    changePassword: (data) => request('/auth/password', { method: 'PUT', body: JSON.stringify(data) }),

    // Categories & Products
    getCategories: () => request('/categories'),
    getProducts: (params = {}) => {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') query.set(k, v);
      });
      const qs = query.toString();
      return request(`/products${qs ? `?${qs}` : ''}`);
    },
    searchProducts: (q) => request(`/products/search?q=${encodeURIComponent(q)}`),
    getProduct: (id) => request(`/products/${id}`),
    getAdminProducts: () => request('/products/admin/all'),
    createProduct: (data) => request('/products', { method: 'POST', body: JSON.stringify(data) }),
    updateProduct: (id, data) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),

    // Cart
    getCart: () => request('/cart'),
    addToCart: (productId, quantity = 1, selectedSize = '') =>
      request('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity, selectedSize }),
      }),
    updateCartItem: (itemId, quantity) =>
      request(`/cart/items/${itemId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
    removeCartItem: (itemId) => request(`/cart/items/${itemId}`, { method: 'DELETE' }),
    clearCart: () => request('/cart', { method: 'DELETE' }),

    // Orders
    placeOrder: (data) => request('/orders', { method: 'POST', body: JSON.stringify(data) }),
    getMyOrders: () => request('/orders/my'),
    getAllOrders: (status = '') =>
      request(`/orders${status ? `?status=${encodeURIComponent(status)}` : ''}`),
    updateOrderStatus: (id, status) =>
      request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

    // Contact
    submitContact: (data) => request('/contact', { method: 'POST', body: JSON.stringify(data) }),
    getContactMessages: () => request('/contact'),
    updateContactStatus: (id, status) =>
      request(`/contact/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    deleteContactMessage: (id) => request(`/contact/${id}`, { method: 'DELETE' }),

    // Admin
    getAdminStats: () => request('/admin/stats'),
    getAdminUsers: () => request('/admin/users'),
  };

  window.VRAPI = API;
})();
