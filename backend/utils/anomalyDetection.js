const MoodLog    = require('../models/MoodLog');
const Assessment = require('../models/Assessment');
const Alert      = require('../models/Alert');
const logger     = require('./logger');

exports.runAnomalyDetection = async (io) => {
  const yesterday = new Date(Date.now() - 24*60*60*1000);
  const recentAssessments = await Assessment.find({ createdAt: { $gte: yesterday }, severity: { $in: ['moderately_severe','severe'] } }).populate('user','_id name');
  for (const a of recentAssessments) {
    const exists = await Alert.findOne({ user: a.user._id, type: 'DEPRESSION_RISK', createdAt: { $gte: yesterday } });
    if (!exists) {
      const alert = await Alert.create({ user: a.user._id, type: 'DEPRESSION_RISK', message: `PHQ-9 score ${a.score}/27 — ${a.severity} depression indicators`, severity: 'high' });
      io?.to(String(a.user._id)).emit('alert', alert);
      logger.info(`Depression risk alert created for user ${a.user.name}`);
    }
  }
};
