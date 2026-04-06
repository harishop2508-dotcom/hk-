const jwt    = require('jsonwebtoken');
const User   = require('../models/User');
const logger = require('../utils/logger');

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET || 'secret', { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'All fields required' });
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });
    const user = await User.create({ name, email, password });
    const token = signToken(user._id);
    logger.info(`New user registered: ${email}`);
    res.status(201).json({ token, user: user.toPublic() });
  } catch (err) {
    logger.error('Register error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: 'Invalid email or password' });
    if (!user.isActive) return res.status(403).json({ message: 'Account disabled' });
    user.lastLogin = new Date();
    user.loginHistory.push({ timestamp: new Date(), ip: req.ip, userAgent: req.headers['user-agent'] });
    await user.save();
    const token = signToken(user._id);
    logger.info(`User logged in: ${email}`);
    res.json({ token, user: user.toPublic() });
  } catch (err) {
    logger.error('Login error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getMe = async (req, res) => res.json(req.user.toPublic());

exports.updateProfile = async (req, res) => {
  try {
    const { name } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, { name }, { new: true, runValidators: true });
    res.json(user.toPublic());
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
