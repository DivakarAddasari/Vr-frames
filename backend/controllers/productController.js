const productModel = require('../models/productModel');
const categoryModel = require('../models/categoryModel');
const { AppError } = require('../middleware/errorHandler');
const {
  isNonEmptyString,
  isPositiveInt,
  isNonNegativeNumber,
  slugify,
  sanitizeImageUrl,
} = require('../middleware/validate');

function parseProductPayload(body, existing = null) {
  const name = body.name !== undefined ? String(body.name).trim() : existing?.name;
  const description =
    body.description !== undefined ? String(body.description).trim() : existing?.description;
  const categoryId =
    body.categoryId !== undefined
      ? Number(body.categoryId)
      : body.category_id !== undefined
      ? Number(body.category_id)
      : existing?.category_id;
  const price = body.price !== undefined ? Number(body.price) : existing?.price;
  const rawCompare =
    body.compareAtPrice !== undefined ? body.compareAtPrice : body.compare_at_price;
  const compareAtPrice =
    rawCompare === '' || rawCompare === null
      ? null
      : rawCompare !== undefined
      ? Number(rawCompare)
      : existing?.compare_at_price ?? null;
  const stock = body.stock !== undefined ? Number(body.stock) : existing?.stock ?? 0;
  const sizeOptions =
    body.sizeOptions !== undefined
      ? String(body.sizeOptions).trim()
      : body.size_options !== undefined
      ? String(body.size_options).trim()
      : existing?.size_options || '8x10 in,12x16 in,16x20 in';
  const material =
    body.material !== undefined
      ? String(body.material).trim()
      : existing?.material || 'Solid Hardwood & Archival Glass';
  const color =
    body.color !== undefined
      ? String(body.color).trim()
      : existing?.color || 'Matte Black & Brushed Gold';
  const rawImage = body.imageUrl !== undefined ? body.imageUrl : body.image_url;
  const imageUrl =
    rawImage !== undefined ? sanitizeImageUrl(rawImage) : existing?.image_url || '';
  const isFeatured =
    body.isFeatured !== undefined
      ? Boolean(body.isFeatured)
      : body.is_featured !== undefined
      ? Boolean(Number(body.is_featured))
      : Boolean(existing?.is_featured);
  const isActive =
    body.isActive !== undefined
      ? Boolean(body.isActive)
      : body.is_active !== undefined
      ? Boolean(Number(body.is_active))
      : existing
      ? Boolean(existing.is_active)
      : true;

  if (!isNonEmptyString(name, 2, 160)) {
    throw new AppError('Product name must be between 2 and 160 characters.', 400);
  }
  if (!isNonEmptyString(description, 10, 4000)) {
    throw new AppError('Product description must be at least 10 characters.', 400);
  }
  if (!isPositiveInt(categoryId)) {
    throw new AppError('Please select a valid category.', 400);
  }
  if (!isNonNegativeNumber(price) || price <= 0) {
    throw new AppError('Price must be greater than 0.', 400);
  }
  if (compareAtPrice !== null && (!isNonNegativeNumber(compareAtPrice) || compareAtPrice < price)) {
    throw new AppError('Compare-at price must be greater than or equal to the selling price.', 400);
  }
  if (!Number.isInteger(stock) || stock < 0) {
    throw new AppError('Stock quantity must be a whole number (0 or higher).', 400);
  }
  if (!imageUrl) {
    throw new AppError('Please provide a valid image path (images/...) or HTTP(S) URL.', 400);
  }

  return {
    categoryId,
    name,
    description,
    price: Number(price.toFixed(2)),
    compareAtPrice: compareAtPrice !== null ? Number(compareAtPrice.toFixed(2)) : null,
    stock,
    sizeOptions: sizeOptions || '8x10 in,12x16 in,16x20 in',
    material,
    color,
    imageUrl,
    isFeatured,
    isActive,
  };
}

async function listProducts(req, res, next) {
  try {
    const {
      category,
      search,
      featured,
      minPrice,
      maxPrice,
      sort,
      limit = 48,
      page = 1,
      includeInactive,
    } = req.query;

    const safeLimit = Math.min(Math.max(Number(limit) || 48, 1), 100);
    const safePage = Math.max(Number(page) || 1, 1);
    const offset = (safePage - 1) * safeLimit;
    const allowInactive = includeInactive === 'true' && req.user?.role === 'admin';

    const result = await productModel.list({
      category,
      search,
      featured,
      minPrice,
      maxPrice,
      sort,
      includeInactive: allowInactive,
      limit: safeLimit,
      offset,
    });

    return res.json({
      success: true,
      data: {
        products: result.items,
        pagination: {
          total: result.total,
          page: safePage,
          limit: safeLimit,
          totalPages: Math.ceil(result.total / safeLimit) || 1,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function listAdminProducts(_req, res, next) {
  try {
    const result = await productModel.list({ includeInactive: true, limit: 100, sort: 'newest' });
    return res.json({
      success: true,
      data: { products: result.items, total: result.total },
    });
  } catch (err) {
    return next(err);
  }
}

async function searchProducts(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.json({ success: true, data: { products: [], total: 0 } });
    }
    const result = await productModel.list({ search: q, limit: 30 });
    return res.json({
      success: true,
      data: { products: result.items, total: result.total },
    });
  } catch (err) {
    return next(err);
  }
}

async function getProduct(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!isPositiveInt(id)) {
      throw new AppError('Invalid product ID.', 400);
    }

    const product = await productModel.findById(id);
    if (!product) {
      throw new AppError('Product not found.', 404);
    }

    const related = await productModel.findRelated(product.category_id, product.id, 4);
    return res.json({
      success: true,
      data: { product, related },
    });
  } catch (err) {
    return next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const payload = parseProductPayload(req.body || {});
    const category = await categoryModel.findById(payload.categoryId);
    if (!category) {
      throw new AppError('Selected category does not exist.', 400);
    }

    const baseSlug = slugify(payload.name) || 'frame';
    payload.slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const product = await productModel.create(payload);
    return res.status(201).json({
      success: true,
      message: 'Product added successfully.',
      data: { product },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!isPositiveInt(id)) {
      throw new AppError('Invalid product ID.', 400);
    }

    const existing = await productModel.findById(id, { includeInactive: true });
    if (!existing) {
      throw new AppError('Product not found.', 404);
    }

    const payload = parseProductPayload(req.body || {}, existing);
    const category = await categoryModel.findById(payload.categoryId);
    if (!category) {
      throw new AppError('Selected category does not exist.', 400);
    }

    payload.slug =
      payload.name !== existing.name
        ? `${slugify(payload.name) || 'frame'}-${id}`
        : existing.slug;

    const updated = await productModel.update(id, payload);
    return res.json({
      success: true,
      message: 'Product updated successfully.',
      data: { product: updated },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!isPositiveInt(id)) {
      throw new AppError('Invalid product ID.', 400);
    }

    const deleted = await productModel.remove(id);
    if (!deleted) {
      throw new AppError('Product not found.', 404);
    }

    return res.json({
      success: true,
      message: 'Product deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listProducts,
  listAdminProducts,
  searchProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};
