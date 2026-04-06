const User       = require('../models/User');
const Analysis   = require('../models/Analysis');
const Alert      = require('../models/Alert');
const Assessment = require('../models/Assessment');
const MoodLog    = require('../models/MoodLog');
const mongoose   = require('mongoose');

exports.getStats = async (req, res) => {
  try {
    const [totalUsers, analysesToday, activeAlerts] = await Promise.all([
      User.countDocuments(),
      Analysis.countDocuments({ createdAt: { $gte: new Date(Date.now() - 86400000) } }),
      Alert.countDocuments({ resolved: false }),
    ]);
    const adminStats = await mongoose.connection.db.stats();
    res.json({
      totalUsers, analysesToday, activeAlerts,
      dbSizeMB: (adminStats.dataSize / 1024 / 1024).toFixed(2),
    });
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

exports.getUsers = async (req, res) => {
  try {
    const { search = '', limit = 50, skip = 0 } = req.query;
    const q = search ? { $or: [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }] } : {};
    const [users, total] = await Promise.all([User.find(q).select('-password').sort({ createdAt: -1 }).limit(+limit).skip(+skip), User.countDocuments(q)]);
    res.json({ users, total });
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

exports.getSystemHealth = async (req, res) => {
  const axios = require('axios');
  const health = { backend: true, mongodb: false, ai_engine: false, atlas_sync: false };
  try {
    health.mongodb = mongoose.connection.readyState === 1;
    try {
      await axios.get(`${process.env.AI_ENGINE_URL || 'http://localhost:5001'}/health`, { timeout: 3000 });
      health.ai_engine = true;
    } catch {}
    health.atlas_sync = !!process.env.MONGO_ATLAS_URI;
    res.json(health);
  } catch (err) { res.json(health); }
};

exports.getDatasets = async (req, res) => {
  try {
    const colls = await mongoose.connection.db.listCollections().toArray();
    const info = await Promise.all(colls.map(async c => {
      const stats = await mongoose.connection.db.collection(c.name).stats();
      return { name: c.name, count: stats.count, size: stats.size };
    }));
    res.json({ collections: info });
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
