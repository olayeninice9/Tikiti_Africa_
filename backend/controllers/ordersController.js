const Order = require('../models/Order');
const Ticket = require('../models/Ticket');
const TicketType = require('../models/TicketType');
const QRCode = require('qrcode');

// Verify payment and create order
exports.verifyOrder = async (req, res) => {
  try {
    const { reference, eventId, ticketTypeId, quantity } = req.body;

    // In a real app, verify with Paystack here
    // For demo, we'll assume payment succeeded

    // Get ticket type
    const ticketType = await TicketType.findById(ticketTypeId);
    if (!ticketType) {
      return res.status(404).json({ error: 'Ticket type not found' });
    }

    // Check availability
    if (ticketType.sold + quantity > ticketType.quantity) {
      return res.status(400).json({ error: 'Not enough tickets available' });
    }

    // Create order
    const order = new Order({
      eventId,
      userId: req.user._id,
      tickets: [{
        ticketTypeId,
        quantity,
        price: ticketType.price,
        ticketCodes: []
      }],
      totalAmount: ticketType.price * quantity,
      status: 'completed',
      paymentReference: reference
    });

    await order.save();

    // Generate tickets
    const tickets = [];
    for (let i = 0; i < quantity; i++) {
      const ticketCode = `TKT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      
      // Generate QR code
      const qrData = JSON.stringify({
        ticketCode,
        eventId,
        orderId: order._id
      });
      
      const qrCodeImage = await QRCode.toDataURL(qrData);

      const ticket = new Ticket({
        ticketCode,
        qrCode: qrCodeImage,
        eventId,
        orderId: order._id,
        ticketTypeId,
        attendeeName: req.user.name,
        attendeeEmail: req.user.email
      });

      await ticket.save();
      tickets.push(ticket);
      
      // Add to order's ticket codes
      order.tickets[0].ticketCodes.push(ticketCode);
    }

    // Update sold count
    ticketType.sold += quantity;
    await ticketType.save();

    // Update order with ticket codes
    await order.save();

    res.json({
      success: true,
      orderNumber: order.orderNumber,
      orderId: order._id
    });
  } catch (error) {
    console.error('Order verification error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get order by order number
exports.getOrderByNumber = async (req, res) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber })
      .populate('userId', 'name email')
      .populate('eventId');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Check if user owns this order
    if (order.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Free ticket claim
exports.claimFreeTicket = async (req, res) => {
  try {
    const { eventId, ticketTypeId, quantity } = req.body;

    const ticketType = await TicketType.findById(ticketTypeId);
    if (!ticketType) {
      return res.status(404).json({ error: 'Ticket type not found' });
    }

    if (ticketType.price > 0) {
      return res.status(400).json({ error: 'This is not a free ticket' });
    }

    if (ticketType.sold + quantity > ticketType.quantity) {
      return res.status(400).json({ error: 'Not enough tickets available' });
    }

    // Create order
    const order = new Order({
      eventId,
      userId: req.user._id,
      tickets: [{
        ticketTypeId,
        quantity,
        price: 0,
        ticketCodes: []
      }],
      totalAmount: 0,
      status: 'completed'
    });

    await order.save();

    // Generate tickets (same as above)
    const tickets = [];
    for (let i = 0; i < quantity; i++) {
      const ticketCode = `TKT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      
      const qrData = JSON.stringify({
        ticketCode,
        eventId,
        orderId: order._id
      });
      
      const qrCodeImage = await QRCode.toDataURL(qrData);

      const ticket = new Ticket({
        ticketCode,
        qrCode: qrCodeImage,
        eventId,
        orderId: order._id,
        ticketTypeId,
        attendeeName: req.user.name,
        attendeeEmail: req.user.email
      });

      await ticket.save();
      tickets.push(ticket);
      order.tickets[0].ticketCodes.push(ticketCode);
    }

    ticketType.sold += quantity;
    await ticketType.save();
    await order.save();

    res.json({
      success: true,
      orderNumber: order.orderNumber,
      orderId: order._id
    });
  } catch (error) {
    console.error('Free ticket error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};
