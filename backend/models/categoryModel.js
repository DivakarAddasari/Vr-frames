const { pool } = require('../config/db');

async function listAll() {
  const [rows] = await pool.execute(
    `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.created_at,
            COUNT(CASE WHEN p.is_active = 1 THEN p.id END) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY c.id ASC`
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.execute('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function findBySlug(slug) {
  const [rows] = await pool.execute('SELECT * FROM categories WHERE slug = ? LIMIT 1', [slug]);
  return rows[0] || null;
}

module.exports = { listAll, findById, findBySlug };
