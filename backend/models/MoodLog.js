const mongoose = require('mongoose');
const MoodLogSchema = new mongoose.Schema({
  user:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  mood:  { type: Number, min: 1, max: 5, required: true },
  note:  { type: String, maxlength: 500 },
  date:  { type: Date, default: Date.now },
  tags:  [String],
  aiSentiment: String,
}, { timestamps: true });
module.exports = mongoose.model('MoodLog', MoodLogSchema);
