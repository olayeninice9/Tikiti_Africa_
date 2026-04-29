const mongoose = require('mongoose');

const TicketTypeSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Ticket name is required']
  },
  price: {
    type: Number,
    required: true,
    default: 0
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: 1
  },
  sold: {
    type: Number,
    default: 0
  },
  description: String,
  benefits: [String]
});

module.exports = mongoose.model('TicketType', TicketTypeSchema);