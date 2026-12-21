const { pool } = require('../config/db');

const ALLOWED_STATUSES = ['unread', 'read', 'replied'];

async function create({ name, email, phone = null, subject, message }) {
  const [result] = await pool.execute(
    `INSERT INTO contact_messages (name, email, phone, subject, message)
     VALUES (?, ?, ?, ?, ?)`,
    [name.trim(), email.toLowerCase().trim(), phone ? phone.trim() : null, subject.trim(), message.trim()]
  );
  const [rows] = await pool.execute('SELECT * FROM contact_messages WHERE id = ?', [result.insertId]);
  return rows[0];
}

async function listAll() {
  const [rows] = await pool.execute(
    'SELECT * FROM contact_messages ORDER BY created_at DESC'
  );
  return rows;
}

async function updateStatus(id, status) {
  const [result] = await pool.execute(
    'UPDATE contact_messages SET status = ? WHERE id = ?',
    [status, id]
  );
  if (result.affectedRows === 0) return null;
  const [rows] = await pool.execute('SELECT * FROM contact_messages WHERE id = ?', [id]);
  return rows[0];
}

async function remove(id) {
  const [result] = await pool.execute('DELETE FROM contact_messages WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

async function countUnread() {
  const [rows] = await pool.execute(
    "SELECT COUNT(*) AS count FROM contact_messages WHERE status = 'unread'"
  );
  return rows[0].count;
}

module.exports = { ALLOWED_STATUSES, create, listAll, updateStatus, remove, countUnread };
