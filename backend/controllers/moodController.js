const MoodLog = require('../models/MoodLog');
exports.logMood = async (req, res) => {
  try {
    const m = await MoodLog.create({ user: req.user._id, ...req.body });
    res.status(201).json(m);
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
exports.getHistory = async (req, res) => {
  try {
    const logs = await MoodLog.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(60);
    res.json({ logs });
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
exports.getCalendar = async (req, res) => {
  try {
    const { year, month } = req.params;
    const start = new Date(+year, +month - 1, 1);
    const end   = new Date(+year, +month, 0);
    const logs  = await MoodLog.find({ user: req.user._id, date: { $gte: start, $lte: end } });
    res.json({ logs });
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
