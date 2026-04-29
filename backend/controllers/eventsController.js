const Event = require('../models/Event');
const TicketType = require('../models/TicketType');

// Get all events (public)
exports.getAllEvents = async (req, res) => {
  try {
    const { category, location, date } = req.query;
    let query = { status: 'published' };

    if (category) query.category = category;
    if (location) query.location = { $regex: location, $options: 'i' };
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.date = { $gte: startDate, $lt: endDate };
    }

    const events = await Event.find(query)
      .populate('organizerId', 'name email')
      .sort({ date: 1 });

    // Get ticket types for each event
    const eventsWithTickets = await Promise.all(
      events.map(async (event) => {
        const tickets = await TicketType.find({ eventId: event._id });
        return {
          ...event.toObject(),
          ticketTypes: tickets,
          minPrice: tickets.length > 0 ? Math.min(...tickets.map(t => t.price)) : 0
        };
      })
    );

    res.json(eventsWithTickets);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get events for logged-in organizer
exports.getOrganizerEvents = async (req, res) => {
  try {
    const events = await Event.find({ organizerId: req.user._id })
      .sort({ createdAt: -1 });

    const eventsWithTickets = await Promise.all(
      events.map(async (event) => {
        const tickets = await TicketType.find({ eventId: event._id });
        return {
          ...event.toObject(),
          ticketTypes: tickets,
        };
      })
    );

    res.json(eventsWithTickets);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get single event
exports.getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizerId', 'name email phone');

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const tickets = await TicketType.find({ eventId: event._id });

    res.json({
      ...event.toObject(),
      ticketTypes: tickets
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Create event (organizer only)
exports.createEvent = async (req, res) => {
  try {
    if (req.user.role !== 'organizer') {
      return res.status(403).json({ error: 'Only organizers can create events' });
    }

    const { title, description, date, location, category, bannerImage, ticketTypes } = req.body;

    // Create event
    const event = new Event({
      title,
      description,
      date,
      location,
      category,
      bannerImage,
      organizerId: req.user._id
    });

    await event.save();

    // Create ticket types
    if (ticketTypes && ticketTypes.length > 0) {
      const ticketsToCreate = ticketTypes.map(ticket => ({
        ...ticket,
        eventId: event._id
      }));
      await TicketType.insertMany(ticketsToCreate);
    }

    res.status(201).json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Update event
exports.updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Check if user owns this event
    if (event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );

    res.json(updatedEvent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete event
exports.deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await Event.findByIdAndDelete(req.params.id);
    await TicketType.deleteMany({ eventId: req.params.id });

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
};
