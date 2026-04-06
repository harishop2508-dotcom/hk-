const mongoose = require('mongoose');
const ChatSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role:      { type: String, enum: ['user', 'assistant'], required: true },
  content:   { type: String, required: true, maxlength: 5000 },
  sentiment: { type: String },
  intent:    { type: String },
  sessionId: { type: String },
}, { timestamps: true });
module.exports = mongoose.model('ChatMessage', ChatSchema);
