const cartModel = require('../models/cartModel');
const productModel = require('../models/productModel');
const { AppError } = require('../middleware/errorHandler');
const { isPositiveInt } = require('../middleware/validate');

async function getCart(req, res, next) {
  try {
    const cart = await cartModel.getCart(req.user.id);
    return res.json({ success: true, data: cart });
  } catch (err) {
    return next(err);
  }
}

async function addItem(req, res, next) {
  try {
    const productId = Number(req.body?.productId ?? req.body?.product_id);
    const quantity = req.body?.quantity !== undefined ? Number(req.body.quantity) : 1;
    const requestedSize = String(req.body?.selectedSize ?? req.body?.selected_size ?? '').trim();

    if (!isPositiveInt(productId)) {
      throw new AppError('Valid product ID is required.', 400);
    }
    if (!isPositiveInt(quantity) || quantity > 50) {
      throw new AppError('Quantity must be between 1 and 50.', 400);
    }

    const product = await productModel.findById(productId);
    if (!product) {
      throw new AppError('Product not found or unavailable.', 404);
    }
    if (product.stock < quantity) {
      throw new AppError(`Only ${product.stock} unit(s) available in stock.`, 400);
    }

    const availableSizes = String(product.size_options || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const selectedSize = requestedSize || availableSizes[0] || '8x10 in';

    const cart = await cartModel.addItem(req.user.id, productId, quantity, selectedSize);
    return res.status(201).json({
      success: true,
      message: `${product.name} added to your cart.`,
      data: cart,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateItem(req, res, next) {
  try {
    const itemId = Number(req.params.itemId);
    const quantity = Number(req.body?.quantity);

    if (!isPositiveInt(itemId)) {
      throw new AppError('Invalid cart item ID.', 400);
    }
    if (!isPositiveInt(quantity) || quantity > 50) {
      throw new AppError('Quantity must be between 1 and 50.', 400);
    }

    const existing = await cartModel.findCartItemForUser(req.user.id, itemId);
    if (!existing) {
      throw new AppError('Cart item not found.', 404);
    }
    if (existing.stock < quantity) {
      throw new AppError(`Only ${existing.stock} unit(s) of "${existing.name}" in stock.`, 400);
    }

    const cart = await cartModel.updateItemQuantity(req.user.id, itemId, quantity);
    return res.json({
      success: true,
      message: 'Cart updated.',
      data: cart,
    });
  } catch (err) {
    return next(err);
  }
}

async function removeItem(req, res, next) {
  try {
    const itemId = Number(req.params.itemId);
    if (!isPositiveInt(itemId)) {
      throw new AppError('Invalid cart item ID.', 400);
    }

    const cart = await cartModel.removeItem(req.user.id, itemId);
    if (!cart) {
      throw new AppError('Cart item not found.', 404);
    }

    return res.json({
      success: true,
      message: 'Item removed from cart.',
      data: cart,
    });
  } catch (err) {
    return next(err);
  }
}

async function clearCart(req, res, next) {
  try {
    await cartModel.clearCart(req.user.id);
    const cart = await cartModel.getCart(req.user.id);
    return res.json({
      success: true,
      message: 'Cart cleared.',
      data: cart,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
