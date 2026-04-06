const mongoose = require('mongoose');
const AlertSchema = new mongoose.Schema({
  user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:     { type: String, enum: ['HIGH_STRESS','DEPRESSION_RISK','ANOMALY','BURNOUT','LOW_WELLNESS'], required: true },
  message:  { type: String, required: true },
  severity: { type: String, enum: ['low','medium','high','critical'], default: 'medium' },
  resolved: { type: Boolean, default: false },
  resolvedAt: Date,
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
module.exports = mongoose.model('Alert', AlertSchema);
