const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const MoodLog    = require('../models/MoodLog');
const Assessment = require('../models/Assessment');
const Analysis   = require('../models/Analysis');
router.get('/generate', protect, async (req, res) => {
  try {
    const [moods, assessments, analyses] = await Promise.all([
      MoodLog.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30),
      Assessment.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10),
      Analysis.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30),
    ]);
    const avgMood = moods.length ? moods.reduce((s, m) => s + m.mood, 0) / moods.length : 0;
    res.json({ moods, assessments, analyses, summary: { avgMood: avgMood.toFixed(1), totalAnalyses: analyses.length } });
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
});
module.exports = router;
