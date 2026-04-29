const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tickets: [{
    ticketTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TicketType'
    },
    quantity: Number,
    price: Number,
    ticketCodes: [String] // Individual ticket codes
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentReference: String,
  paymentMethod: {
    type: String,
    enum: ['paystack', 'flutterwave', 'cash'],
    default: 'paystack'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Generate order number before saving
OrderSchema.pre('save', function() {
  if (!this.orderNumber) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const random = Math.floor(1000 + Math.random() * 9000);
    this.orderNumber = `TKT-${year}${month}-${random}`;
  }
});

module.exports = mongoose.model('Order', OrderSchema);