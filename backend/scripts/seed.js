const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Event = require('../models/Event');
const TicketType = require('../models/TicketType');

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('📦 Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Event.deleteMany({});
    await TicketType.deleteMany({});
    console.log('🧹 Cleared existing data');

    // Create demo users
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const organizer = await User.create({
      name: 'Lagos Tech Fest',
      email: 'organizer@demo.com',
      password: hashedPassword,
      phone: '+234 800 000 0000',
      role: 'organizer'
    });

    const attendee = await User.create({
      name: 'Chidi Okonkwo',
      email: 'attendee@demo.com',
      password: hashedPassword,
      phone: '+234 800 000 0001',
      role: 'attendee'
    });

    console.log('👤 Demo users created');

    // Create events
    const events = [
      {
        title: 'Lagos Tech Fest 2024',
        description: 'Africa\'s biggest technology gathering featuring keynote speeches from industry leaders, workshops, and networking opportunities.',
        date: new Date('2024-12-15'),
        location: 'Eko Convention Centre, Lagos',
        category: 'Technology',
        bannerImage: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87',
        organizerId: organizer._id,
        ticketTypes: [
          { name: 'Early Bird', price: 5000, quantity: 100, benefits: ['Access to all sessions', 'Workshop materials', 'Lunch included'] },
          { name: 'Regular', price: 10000, quantity: 200, benefits: ['Access to all sessions', 'Workshop materials'] },
          { name: 'VIP', price: 25000, quantity: 50, benefits: ['Priority seating', 'Meet & greet with speakers', 'VIP lounge access', 'All-inclusive catering'] }
        ]
      },
      {
        title: 'Nairobi Jazz Festival',
        description: 'A celebration of African jazz music featuring top artists from across the continent.',
        date: new Date('2024-11-20'),
        location: 'Uhuru Gardens, Nairobi',
        category: 'Music',
        bannerImage: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819',
        organizerId: organizer._id,
        ticketTypes: [
          { name: 'Regular', price: 3000, quantity: 500, benefits: ['General admission'] },
          { name: 'VIP', price: 8000, quantity: 100, benefits: ['VIP section access', 'Complimentary drinks'] }
        ]
      },
      {
        title: 'Accra Food Fair',
        description: 'Experience the best of West African cuisine with food stalls, cooking demonstrations, and tasting sessions.',
        date: new Date('2024-10-05'),
        location: 'Independence Square, Accra',
        category: 'Food',
        bannerImage: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1',
        organizerId: organizer._id,
        ticketTypes: [
          { name: 'Free', price: 0, quantity: 1000, benefits: ['General entry', 'Sample tastings'] },
          { name: 'VIP Tasting', price: 5000, quantity: 100, benefits: ['All-you-can-eat pass', 'Chef meet & greet', 'Recipe booklet'] }
        ]
      }
    ];

    for (const eventData of events) {
      const { ticketTypes, ...eventInfo } = eventData;
      
      // Create event
      const event = await Event.create(eventInfo);
      
      // Create ticket types
      const ticketsToCreate = ticketTypes.map(ticket => ({
        ...ticket,
        eventId: event._id
      }));
      await TicketType.insertMany(ticketsToCreate);
      
      console.log(`📅 Created event: ${event.title}`);
    }

    console.log('✅ Database seeded successfully!');
    console.log('\n📝 Demo Credentials:');
    console.log('Organizer: organizer@demo.com / password123');
    console.log('Attendee: attendee@demo.com / password123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();