const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Disable buffering so requests fail fast if DB is disconnected
    mongoose.set('bufferCommands', false);
    
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ Connected to MongoDB: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    console.warn(`⚠️ Backend is running, but database is disconnected. API requests will fail.`);
    // Removed process.exit(1) so the server stays alive
  }
};

module.exports = connectDB;
