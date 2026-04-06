const mongoose = require('mongoose');
const AnalysisSchema = new mongoose.Schema({
  user:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:          { type: String, enum: ['text','audio','facial','fusion'], required: true },
  primaryEmotion:{ type: String, required: true },
  confidence:    { type: Number },
  emotions:      { type: Map, of: Number },
  sentiment:     { type: String },
  rawInput:      { type: String },
  modelVersion:  { type: String },
  processingMs:  { type: Number },
  savedToDataset:{ type: Boolean, default: false },
}, { timestamps: true });
module.exports = mongoose.model('Analysis', AnalysisSchema);
