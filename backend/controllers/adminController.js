const userModel = require('../models/userModel');
const productModel = require('../models/productModel');
const orderModel = require('../models/orderModel');
const contactModel = require('../models/contactModel');

async function getDashboardStats(_req, res, next) {
  try {
    const [totalUsers, totalProducts, orderStats, unreadMessages] = await Promise.all([
      userModel.countAll(),
      productModel.countAll(),
      orderModel.getStats(),
      contactModel.countUnread(),
    ]);

    return res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalProducts,
          totalOrders: Number(orderStats.total_orders || 0),
          pendingOrders: Number(orderStats.pending_orders || 0),
          revenue: Number(orderStats.revenue || 0),
          unreadMessages,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(_req, res, next) {
  try {
    const users = await userModel.listAll();
    return res.json({
      success: true,
      data: { users },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDashboardStats, listUsers };
