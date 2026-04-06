const mongoose = require('mongoose');

let isConnected = false;
let connectionType = 'none';

async function connectDB() {
  if (isConnected) return connectionType;

  const opts = {
    useNewUrlParser: true, useUnifiedTopology: true,
    serverSelectionTimeoutMS: 5000,
  };

  // Priority 1: Atlas Cloud (always preferred for real-time sync)
  const cloudURI = process.env.MONGO_URI_CLOUD;
  if (cloudURI && !cloudURI.includes('<user>')) {
    try {
      await mongoose.connect(cloudURI, opts);
      isConnected = true; connectionType = 'cloud';
      console.log('✅ MongoDB Atlas (Cloud) connected — real-time sync active');
      return connectionType;
    } catch (e) { console.warn('⚠️  Atlas failed, falling back to local:', e.message); }
  }

  // Priority 2: Local MongoDB
  const localURI = process.env.MONGO_URI_LOCAL || 'mongodb://localhost:27017/mindguard';
  try {
    await mongoose.connect(localURI, opts);
    isConnected = true; connectionType = 'local';
    console.log('✅ MongoDB Local connected:', localURI);
    return connectionType;
  } catch (e) { console.warn('⚠️  Local MongoDB unavailable — demo mode:', e.message); isConnected = true; connectionType = 'demo'; }

  return connectionType;
}

module.exports = connectDB;
module.exports.getConnectionType = () => connectionType;
