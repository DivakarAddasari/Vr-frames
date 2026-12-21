const orderModel = require('../models/orderModel');
const { AppError } = require('../middleware/errorHandler');
const { isNonEmptyString, isValidEmail, isValidPhone, isPositiveInt } = require('../middleware/validate');

const ALLOWED_PAYMENT_METHODS = ['Cash on Delivery', 'UPI / QR', 'Credit / Debit Card'];

async function placeOrder(req, res, next) {
  try {
    const {
      shippingName,
      shippingEmail,
      shippingPhone,
      shippingAddress,
      shippingCity,
      shippingState,
      shippingPostalCode,
      paymentMethod = 'Cash on Delivery',
      notes = '',
    } = req.body || {};

    if (!isNonEmptyString(shippingName, 2, 120)) {
      throw new AppError('Recipient name is required.', 400);
    }
    if (!isValidEmail(shippingEmail)) {
      throw new AppError('Please provide a valid email address for order updates.', 400);
    }
    if (!shippingPhone || !isValidPhone(shippingPhone)) {
      throw new AppError('Please provide a valid delivery phone number.', 400);
    }
    if (!isNonEmptyString(shippingAddress, 5, 255)) {
      throw new AppError('Please enter your complete street address.', 400);
    }
    if (!isNonEmptyString(shippingCity, 2, 100)) {
      throw new AppError('City is required.', 400);
    }
    if (!isNonEmptyString(shippingState, 2, 100)) {
      throw new AppError('State is required.', 400);
    }
    if (!isNonEmptyString(shippingPostalCode, 4, 20)) {
      throw new AppError('Valid PIN / postal code is required.', 400);
    }

    const safePayment = ALLOWED_PAYMENT_METHODS.includes(paymentMethod)
      ? paymentMethod
      : 'Cash on Delivery';

    const order = await orderModel.createFromCart(req.user.id, {
      shippingName: shippingName.trim(),
      shippingEmail: shippingEmail.toLowerCase().trim(),
      shippingPhone: shippingPhone.trim(),
      shippingAddress: shippingAddress.trim(),
      shippingCity: shippingCity.trim(),
      shippingState: shippingState.trim(),
      shippingPostalCode: shippingPostalCode.trim(),
      paymentMethod: safePayment,
      notes: String(notes || '').trim().slice(0, 500),
    });

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyOrders(req, res, next) {
  try {
    const orders = await orderModel.listByUser(req.user.id);
    return res.json({ success: true, data: { orders } });
  } catch (err) {
    return next(err);
  }
}

async function getOrderById(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!isPositiveInt(id)) {
      throw new AppError('Invalid order ID.', 400);
    }

    const order = await orderModel.findById(id);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Access denied.', 403);
    }

    return res.json({ success: true, data: { order } });
  } catch (err) {
    return next(err);
  }
}

async function listAllOrders(req, res, next) {
  try {
    const orders = await orderModel.listAll({ status: req.query.status });
    return res.json({ success: true, data: { orders } });
  } catch (err) {
    return next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const status = String(req.body?.status || '').trim().toLowerCase();

    if (!isPositiveInt(id)) {
      throw new AppError('Invalid order ID.', 400);
    }
    if (!orderModel.ALLOWED_STATUSES.includes(status)) {
      throw new AppError(`Status must be one of: ${orderModel.ALLOWED_STATUSES.join(', ')}`, 400);
    }

    const order = await orderModel.updateStatus(id, status);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    return res.json({
      success: true,
      message: `Order status updated to "${status}".`,
      data: { order },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  placeOrder,
  getMyOrders,
  getOrderById,
  listAllOrders,
  updateOrderStatus,
};
