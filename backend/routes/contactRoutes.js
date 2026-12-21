const express = require('express');
const contactController = require('../controllers/contactController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Public contact form submission
router.post('/', contactController.submitMessage);

// Admin message management
router.get('/', authenticate, requireAdmin, contactController.listMessages);
router.patch('/:id/status', authenticate, requireAdmin, contactController.updateMessageStatus);
router.delete('/:id', authenticate, requireAdmin, contactController.deleteMessage);

module.exports = router;
