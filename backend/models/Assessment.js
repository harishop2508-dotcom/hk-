const mongoose = require('mongoose');
const AssessmentSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:      { type: String, enum: ['PHQ-9', 'GAD-7', 'MBI', 'PSS'], required: true },
  answers:   [{ type: Number }],
  score:     { type: Number, required: true },
  severity:  { type: String, enum: ['minimal','mild','moderate','moderately_severe','severe'] },
  aiAnalysis:{ emotion: String, confidence: Number, recommendation: String },
  savedToDataset: { type: Boolean, default: false },
}, { timestamps: true });
AssessmentSchema.pre('save', function (next) {
  const s = this.score;
  if (this.type === 'PHQ-9') {
    if (s <= 4) this.severity = 'minimal';
    else if (s <= 9) this.severity = 'mild';
    else if (s <= 14) this.severity = 'moderate';
    else if (s <= 19) this.severity = 'moderately_severe';
    else this.severity = 'severe';
  }
  next();
});
module.exports = mongoose.model('Assessment', AssessmentSchema);
