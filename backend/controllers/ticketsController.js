const Ticket = require('../models/Ticket');
const Event = require('../models/Event');

// Validate ticket (for check-in)
exports.validateTicket = async (req, res) => {
  try {
    const { ticketCode, eventId } = req.body;

    const ticket = await Ticket.findOne({ ticketCode, eventId })
      .populate('eventId');

    if (!ticket) {
      return res.status(404).json({ valid: false, message: 'Invalid ticket' });
    }

    if (ticket.checkedIn) {
      return res.status(400).json({ valid: false, message: 'Ticket already used' });
    }

    res.json({
      valid: true,
      ticket: {
        attendeeName: ticket.attendeeName,
        attendeeEmail: ticket.attendeeEmail,
        eventTitle: ticket.eventId.title
      }
    });
  } catch (error) {
    console.error('Ticket validation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Check-in ticket
exports.checkinTicket = async (req, res) => {
  try {
    const { ticketCode, eventId } = req.body;

    const ticket = await Ticket.findOne({ ticketCode, eventId });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    if (ticket.checkedIn) {
      return res.status(400).json({ error: 'Ticket already checked in' });
    }

    ticket.checkedIn = true;
    ticket.checkInTime = new Date();
    await ticket.save();

    res.json({ success: true, message: 'Check-in successful' });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};
