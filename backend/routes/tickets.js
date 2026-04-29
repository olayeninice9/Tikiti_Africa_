const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const ticketsController = require('../controllers/ticketsController');

// Validate ticket (for check-in)
router.post('/validate', auth, ticketsController.validateTicket);

// Check-in ticket
router.post('/checkin', auth, ticketsController.checkinTicket);

module.exports = router;