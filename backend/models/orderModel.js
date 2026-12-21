const { pool } = require('../config/db');
const { computeTotals } = require('./cartModel');
const { AppError } = require('../middleware/errorHandler');

const ALLOWED_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

function generateOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-6);
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `VRF-${stamp}-${rand}`;
}

async function createFromCart(userId, shippingData) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [cartRows] = await connection.execute(
      'SELECT id FROM cart WHERE user_id = ? LIMIT 1',
      [userId]
    );
    if (cartRows.length === 0) {
      throw new AppError('Your shopping cart is empty.', 400);
    }
    const cartId = cartRows[0].id;

    const [cartItems] = await connection.execute(
      `SELECT ci.id, ci.product_id, ci.quantity, ci.selected_size,
              p.name, p.image_url, p.price, p.stock, p.is_active,
              ROUND(p.price * ci.quantity, 2) AS line_total
       FROM cart_items ci
       INNER JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = ?
       FOR UPDATE`,
      [cartId]
    );

    if (cartItems.length === 0) {
      throw new AppError('Your shopping cart is empty.', 400);
    }

    for (const item of cartItems) {
      if (!item.is_active) {
        throw new AppError(`"${item.name}" is currently unavailable. Please remove it from your cart.`, 400);
      }
      if (item.stock < item.quantity) {
        throw new AppError(`Only ${item.stock} unit(s) of "${item.name}" remain in stock.`, 400);
      }
    }

    const totals = computeTotals(cartItems);
    const orderNumber = generateOrderNumber();

    const [orderResult] = await connection.execute(
      `INSERT INTO orders
        (order_number, user_id, status, subtotal, shipping_fee, tax, total, payment_method,
         shipping_name, shipping_email, shipping_phone, shipping_address,
         shipping_city, shipping_state, shipping_postal_code, notes)
       VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderNumber,
        userId,
        totals.subtotal,
        totals.shippingFee,
        totals.tax,
        totals.total,
        shippingData.paymentMethod,
        shippingData.shippingName,
        shippingData.shippingEmail,
        shippingData.shippingPhone,
        shippingData.shippingAddress,
        shippingData.shippingCity,
        shippingData.shippingState,
        shippingData.shippingPostalCode,
        shippingData.notes || null,
      ]
    );

    const orderId = orderResult.insertId;

    for (const item of cartItems) {
      await connection.execute(
        `INSERT INTO order_items
          (order_id, product_id, product_name, product_image, selected_size,
           unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.name,
          item.image_url,
          item.selected_size,
          item.price,
          item.quantity,
          item.line_total,
        ]
      );

      await connection.execute(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    await connection.execute('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
    await connection.commit();

    return findById(orderId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function attachItems(orders) {
  if (!orders.length) return orders;
  const ids = orders.map((o) => o.id);
  const placeholders = ids.map(() => '?').join(',');
  const [items] = await pool.execute(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
    ids
  );

  const grouped = new Map();
  for (const item of items) {
    if (!grouped.has(item.order_id)) grouped.set(item.order_id, []);
    grouped.get(item.order_id).push(item);
  }

  return orders.map((order) => ({
    ...order,
    items: grouped.get(order.id) || [],
  }));
}

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     WHERE o.id = ?
     LIMIT 1`,
    [id]
  );
  if (!rows.length) return null;
  const [enriched] = await attachItems(rows);
  return enriched;
}

async function listByUser(userId) {
  const [rows] = await pool.execute(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [userId]
  );
  return attachItems(rows);
}

async function listAll({ status } = {}) {
  const conditions = [];
  const params = [];

  if (status && ALLOWED_STATUSES.includes(status)) {
    conditions.push('o.status = ?');
    params.push(status);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.execute(
    `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     ${whereClause}
     ORDER BY o.created_at DESC`,
    params
  );
  return attachItems(rows);
}

async function updateStatus(id, status) {
  const [result] = await pool.execute('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
  if (result.affectedRows === 0) return null;
  return findById(id);
}

async function getStats() {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS total_orders,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
            COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total ELSE 0 END), 0) AS revenue
     FROM orders`
  );
  return rows[0];
}

module.exports = {
  ALLOWED_STATUSES,
  createFromCart,
  findById,
  listByUser,
  listAll,
  updateStatus,
  getStats,
};
