const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const ordersController = require('../controllers/ordersController');

// Verify payment and create order
router.post('/verify', auth, ordersController.verifyOrder);

// Get order by order number
router.get('/:orderNumber', auth, ordersController.getOrderByNumber);

// Free ticket claim
router.post('/free', auth, ordersController.claimFreeTicket);

module.exports = router;