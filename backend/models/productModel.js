const { pool } = require('../config/db');

const SORT_MAP = {
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id ASC',
  price_desc: 'p.price DESC, p.id DESC',
  name_asc: 'p.name ASC',
  featured: 'p.is_featured DESC, p.created_at DESC',
};

const SELECT_PRODUCT = `
  SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
         p.name, p.slug, p.description, p.price, p.compare_at_price, p.stock,
         p.size_options, p.material, p.color, p.image_url, p.is_featured,
         p.is_active, p.created_at, p.updated_at
  FROM products p
  INNER JOIN categories c ON c.id = p.category_id
`;

async function list({
  category,
  search,
  featured,
  minPrice,
  maxPrice,
  sort = 'featured',
  includeInactive = false,
  limit = 50,
  offset = 0,
} = {}) {
  const conditions = [];
  const params = [];

  if (!includeInactive) {
    conditions.push('p.is_active = 1');
  }

  if (category) {
    if (/^\d+$/.test(String(category))) {
      conditions.push('p.category_id = ?');
      params.push(Number(category));
    } else {
      conditions.push('c.slug = ?');
      params.push(String(category).trim().toLowerCase());
    }
  }

  if (search && String(search).trim()) {
    const like = `%${String(search).trim()}%`;
    conditions.push('(p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ? OR p.material LIKE ? OR p.color LIKE ?)');
    params.push(like, like, like, like, like);
  }

  if (featured === true || featured === 'true' || featured === '1') {
    conditions.push('p.is_featured = 1');
  }

  if (minPrice !== undefined && minPrice !== '' && Number.isFinite(Number(minPrice))) {
    conditions.push('p.price >= ?');
    params.push(Number(minPrice));
  }

  if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(Number(maxPrice))) {
    conditions.push('p.price <= ?');
    params.push(Number(maxPrice));
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = SORT_MAP[sort] || SORT_MAP.featured;
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safeOffset = Math.max(Number(offset) || 0, 0);

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.execute(
    `${SELECT_PRODUCT} ${whereClause} ORDER BY ${orderBy} LIMIT ${safeLimit} OFFSET ${safeOffset}`,
    params
  );

  return { items: rows, total: countRows[0].total };
}

async function findById(id, { includeInactive = false } = {}) {
  const activeFilter = includeInactive ? '' : 'AND p.is_active = 1';
  const [rows] = await pool.execute(
    `${SELECT_PRODUCT} WHERE p.id = ? ${activeFilter} LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findRelated(categoryId, excludeId, limit = 4) {
  const safeLimit = Math.min(Math.max(Number(limit) || 4, 1), 12);
  const [rows] = await pool.execute(
    `${SELECT_PRODUCT}
     WHERE p.category_id = ? AND p.id <> ? AND p.is_active = 1
     ORDER BY p.is_featured DESC, p.created_at DESC
     LIMIT ${safeLimit}`,
    [categoryId, excludeId]
  );
  return rows;
}

async function create(data) {
  const [result] = await pool.execute(
    `INSERT INTO products
      (category_id, name, slug, description, price, compare_at_price, stock,
       size_options, material, color, image_url, is_featured, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.categoryId,
      data.name,
      data.slug,
      data.description,
      data.price,
      data.compareAtPrice ?? null,
      data.stock,
      data.sizeOptions,
      data.material,
      data.color,
      data.imageUrl,
      data.isFeatured ? 1 : 0,
      data.isActive !== undefined ? (data.isActive ? 1 : 0) : 1,
    ]
  );
  return findById(result.insertId, { includeInactive: true });
}

async function update(id, data) {
  await pool.execute(
    `UPDATE products
     SET category_id = ?, name = ?, slug = ?, description = ?, price = ?,
         compare_at_price = ?, stock = ?, size_options = ?, material = ?,
         color = ?, image_url = ?, is_featured = ?, is_active = ?
     WHERE id = ?`,
    [
      data.categoryId,
      data.name,
      data.slug,
      data.description,
      data.price,
      data.compareAtPrice ?? null,
      data.stock,
      data.sizeOptions,
      data.material,
      data.color,
      data.imageUrl,
      data.isFeatured ? 1 : 0,
      data.isActive ? 1 : 0,
      id,
    ]
  );
  return findById(id, { includeInactive: true });
}

async function remove(id) {
  const [result] = await pool.execute('DELETE FROM products WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

async function countAll() {
  const [rows] = await pool.execute('SELECT COUNT(*) AS count FROM products WHERE is_active = 1');
  return rows[0].count;
}

module.exports = {
  list,
  findById,
  findRelated,
  create,
  update,
  remove,
  countAll,
};
