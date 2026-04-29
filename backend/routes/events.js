const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const eventsController = require('../controllers/eventsController');

// Get all events (public)
router.get('/', eventsController.getAllEvents);

// Get organizer's own events (must be before /:id)
router.get('/organizer/me', auth, eventsController.getOrganizerEvents);

// Get single event
router.get('/:id', eventsController.getEventById);

// Create event (organizer only)
router.post('/', auth, eventsController.createEvent);

// Update event
router.put('/:id', auth, eventsController.updateEvent);

// Delete event
router.delete('/:id', auth, eventsController.deleteEvent);

module.exports = router;