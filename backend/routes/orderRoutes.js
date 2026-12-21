const express = require('express');
const orderController = require('../controllers/orderController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// Customer routes
router.post('/', orderController.placeOrder);
router.get('/my', orderController.getMyOrders);

// Admin routes
router.get('/', requireAdmin, orderController.listAllOrders);
router.patch('/:id/status', requireAdmin, orderController.updateOrderStatus);

// Shared detail route (owner or admin)
router.get('/:id', orderController.getOrderById);

module.exports = router;
