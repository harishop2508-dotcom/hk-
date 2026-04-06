const mongoose = require('mongoose');
const logger   = require('../utils/logger');

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/mindguard';
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    logger.info(`MongoDB connected: ${conn.connection.host}`);

    // Try Atlas as secondary if configured
    if (process.env.MONGO_ATLAS_URI && process.env.MONGO_ATLAS_URI !== uri) {
      try {
        mongoose.createConnection(process.env.MONGO_ATLAS_URI);
        logger.info('MongoDB Atlas secondary connection established');
      } catch (e) { logger.warn('Atlas secondary connection skipped:', e.message); }
    }
  } catch (err) {
    logger.error('MongoDB connection error:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
