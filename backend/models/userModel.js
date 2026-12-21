const { pool } = require('../config/db');

const PUBLIC_USER_FIELDS =
  'id, full_name, email, phone, address, city, state, postal_code, role, created_at, updated_at';

async function findByEmail(email) {
  const [rows] = await pool.execute(
    'SELECT * FROM users WHERE email = ? LIMIT 1',
    [email.toLowerCase().trim()]
  );
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findByIdWithPassword(id) {
  const [rows] = await pool.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function create({ fullName, email, passwordHash, phone = null, role = 'customer' }) {
  const [result] = await pool.execute(
    `INSERT INTO users (full_name, email, password_hash, phone, role)
     VALUES (?, ?, ?, ?, ?)`,
    [fullName.trim(), email.toLowerCase().trim(), passwordHash, phone ? phone.trim() : null, role]
  );
  return findById(result.insertId);
}

async function updateProfile(id, { fullName, phone, address, city, state, postalCode }) {
  await pool.execute(
    `UPDATE users
     SET full_name = ?, phone = ?, address = ?, city = ?, state = ?, postal_code = ?
     WHERE id = ?`,
    [
      fullName.trim(),
      phone ? phone.trim() : null,
      address ? address.trim() : null,
      city ? city.trim() : null,
      state ? state.trim() : null,
      postalCode ? postalCode.trim() : null,
      id,
    ]
  );
  return findById(id);
}

async function updatePassword(id, passwordHash) {
  await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);
}

async function listAll() {
  const [rows] = await pool.execute(
    `SELECT u.${PUBLIC_USER_FIELDS.split(', ').join(', u.')},
            COUNT(o.id) AS order_count,
            COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN o.total ELSE 0 END), 0) AS total_spent
     FROM users u
     LEFT JOIN orders o ON o.user_id = u.id
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  );
  return rows;
}

async function countAll() {
  const [rows] = await pool.execute('SELECT COUNT(*) AS count FROM users');
  return rows[0].count;
}

module.exports = {
  findByEmail,
  findById,
  findByIdWithPassword,
  create,
  updateProfile,
  updatePassword,
  listAll,
  countAll,
};
