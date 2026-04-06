const axios       = require('axios');
const ChatMessage = require('../models/ChatMessage');
const logger      = require('../utils/logger');
const AI_URL      = process.env.AI_ENGINE_URL || 'http://localhost:5001';

exports.sendMessage = async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message?.trim()) return res.status(400).json({ message: 'Message required' });

    // Save user message
    await ChatMessage.create({ user: req.user._id, role: 'user', content: message });

    // Call AI engine
    let aiResponse = { response: 'I hear you. Could you tell me more about how you\'re feeling?', sentiment: 'neutral' };
    try {
      const aiRes = await axios.post(`${AI_URL}/chat`, { message, history }, { timeout: 30000 });
      aiResponse = aiRes.data;
    } catch (e) { logger.warn('AI chat fallback:', e.message); }

    // Save assistant message
    await ChatMessage.create({
      user: req.user._id, role: 'assistant',
      content: aiResponse.response, sentiment: aiResponse.sentiment,
    });

    res.json(aiResponse);
  } catch (err) {
    logger.error('Chat error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getChatHistory = async (req, res) => {
  try {
    const { limit = 50, skip = 0 } = req.query;
    const messages = await ChatMessage.find({ user: req.user._id })
      .sort({ createdAt: -1 }).limit(+limit).skip(+skip).lean();
    res.json({ messages: messages.reverse() });
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

exports.clearHistory = async (req, res) => {
  try {
    await ChatMessage.deleteMany({ user: req.user._id });
    res.json({ message: 'History cleared' });
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};
