const express = require('express');
const productController = require('../controllers/productController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/', productController.listProducts);
router.get('/search', productController.searchProducts);

// Admin route placed before "/:id" so Express matches it first
router.get('/admin/all', authenticate, requireAdmin, productController.listAdminProducts);

router.get('/:id', productController.getProduct);

// Admin CRUD routes
router.post('/', authenticate, requireAdmin, productController.createProduct);
router.put('/:id', authenticate, requireAdmin, productController.updateProduct);
router.delete('/:id', authenticate, requireAdmin, productController.deleteProduct);

module.exports = router;
