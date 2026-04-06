const Alert = require('../models/Alert');
exports.getAlerts = async (req, res) => {
  try {
    const q = req.user.role === 'admin' ? {} : { user: req.user._id };
    const alerts = await Alert.find(q).populate('user', 'name email').sort({ createdAt: -1 }).limit(50);
    res.json({ alerts });
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
exports.resolveAlert = async (req, res) => {
  try {
    const a = await Alert.findByIdAndUpdate(req.params.id, { resolved: true, resolvedAt: new Date(), resolvedBy: req.user._id }, { new: true });
    if (!a) return res.status(404).json({ message: 'Alert not found' });
    res.json(a);
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
