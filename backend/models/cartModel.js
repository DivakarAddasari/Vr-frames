const { pool } = require('../config/db');

const FREE_SHIPPING_THRESHOLD = 2500;
const FLAT_SHIPPING_FEE = 149;
const GST_RATE = 0.12;

function computeTotals(items) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.line_total), 0);
  const roundedSubtotal = Number(subtotal.toFixed(2));
  const shippingFee = roundedSubtotal === 0 || roundedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const tax = Number((roundedSubtotal * GST_RATE).toFixed(2));
  const total = Number((roundedSubtotal + shippingFee + tax).toFixed(2));
  const itemCount = items.reduce((sum, item) => sum + Number(item.quantity), 0);

  return {
    subtotal: roundedSubtotal,
    shippingFee,
    tax,
    total,
    itemCount,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    amountForFreeShipping: Math.max(0, Number((FREE_SHIPPING_THRESHOLD - roundedSubtotal).toFixed(2))),
  };
}

async function getOrCreateCartId(userId) {
  const [rows] = await pool.execute('SELECT id FROM cart WHERE user_id = ? LIMIT 1', [userId]);
  if (rows.length > 0) return rows[0].id;

  const [result] = await pool.execute('INSERT INTO cart (user_id) VALUES (?)', [userId]);
  return result.insertId;
}

async function getCart(userId) {
  const cartId = await getOrCreateCartId(userId);
  const [items] = await pool.execute(
    `SELECT ci.id, ci.product_id, ci.quantity, ci.selected_size,
            p.name, p.price, p.compare_at_price, p.stock, p.image_url,
            p.size_options, p.is_active, c.name AS category_name,
            ROUND(p.price * ci.quantity, 2) AS line_total
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     INNER JOIN categories c ON c.id = p.category_id
     WHERE ci.cart_id = ?
     ORDER BY ci.created_at DESC`,
    [cartId]
  );

  return {
    cartId,
    items,
    summary: computeTotals(items),
  };
}

async function addItem(userId, productId, quantity, selectedSize) {
  const cartId = await getOrCreateCartId(userId);
  await pool.execute(
    `INSERT INTO cart_items (cart_id, product_id, quantity, selected_size)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
    [cartId, productId, quantity, selectedSize]
  );
  return getCart(userId);
}

async function findCartItemForUser(userId, itemId) {
  const [rows] = await pool.execute(
    `SELECT ci.id, ci.cart_id, ci.product_id, ci.quantity, ci.selected_size, p.stock, p.name
     FROM cart_items ci
     INNER JOIN cart c ON c.id = ci.cart_id
     INNER JOIN products p ON p.id = ci.product_id
     WHERE ci.id = ? AND c.user_id = ?
     LIMIT 1`,
    [itemId, userId]
  );
  return rows[0] || null;
}

async function updateItemQuantity(userId, itemId, quantity) {
  const cartId = await getOrCreateCartId(userId);
  const [result] = await pool.execute(
    'UPDATE cart_items SET quantity = ? WHERE id = ? AND cart_id = ?',
    [quantity, itemId, cartId]
  );
  if (result.affectedRows === 0) return null;
  return getCart(userId);
}

async function removeItem(userId, itemId) {
  const cartId = await getOrCreateCartId(userId);
  const [result] = await pool.execute(
    'DELETE FROM cart_items WHERE id = ? AND cart_id = ?',
    [itemId, cartId]
  );
  if (result.affectedRows === 0) return null;
  return getCart(userId);
}

async function clearCart(userId, connection = pool) {
  const [rows] = await connection.execute('SELECT id FROM cart WHERE user_id = ? LIMIT 1', [userId]);
  if (rows.length > 0) {
    await connection.execute('DELETE FROM cart_items WHERE cart_id = ?', [rows[0].id]);
  }
}

module.exports = {
  getOrCreateCartId,
  getCart,
  addItem,
  findCartItemForUser,
  updateItemQuantity,
  removeItem,
  clearCart,
  computeTotals,
};
