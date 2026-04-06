const Assessment = require('../models/Assessment');
exports.submit = async (req, res) => {
  try {
    const { type = 'PHQ-9', answers, score } = req.body;
    const a = await Assessment.create({ user: req.user._id, type, answers, score });
    res.status(201).json(a);
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
exports.getHistory = async (req, res) => {
  try {
    const list = await Assessment.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20);
    res.json({ assessments: list });
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
