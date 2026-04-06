const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

// ── User ──────────────────────────────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  role:     { type: String, enum: ['user','admin'], default: 'user' },
  avatar:   String,
  isActive: { type: Boolean, default: true },
  profile: {
    age: Number, gender: String, occupation: String,
    baseline_score: { type: Number, default: 50 },
  },
  stats: {
    total_sessions:  { type: Number, default: 0 },
    streak_days:     { type: Number, default: 0 },
    points:          { type: Number, default: 0 },
    badges:          [String],
    last_active:     Date,
  },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
userSchema.methods.comparePassword = function(pwd) { return bcrypt.compare(pwd, this.password); };

// ── Login Log ─────────────────────────────────────────────────────────────────
const loginLogSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ip:        String, userAgent: String,
  success:   { type: Boolean, default: true },
  timestamp: { type: Date, default: Date.now },
});

// ── Assessment ────────────────────────────────────────────────────────────────
const assessmentSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:      { type: String, enum: ['PHQ-9','GAD-7','PSS','DASS-21','Custom'], default: 'PHQ-9' },
  responses: [{ question: String, answer: Number, weight: Number }],
  scores: {
    total: Number, depression: Number, anxiety: Number, stress: Number,
    severity: { type: String, enum: ['minimal','mild','moderate','moderately_severe','severe'] },
  },
  ai_insights:   String,
  risk_level:    { type: String, enum: ['low','moderate','high','critical'], default: 'low' },
  recommendations: [String],
}, { timestamps: true });

// ── Mood Entry ────────────────────────────────────────────────────────────────
const moodSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  score:   { type: Number, min: 1, max: 10, required: true },
  emotion: { type: String, enum: ['joy','sadness','anger','fear','surprise','disgust','neutral'] },
  note:    String,
  tags:    [String],
  factors: {
    sleep_hours: Number, exercise: Boolean, social: Boolean,
    work_stress: Number, weather: String,
  },
  date: { type: Date, default: Date.now },
}, { timestamps: true });

// ── Emotion Analysis ──────────────────────────────────────────────────────────
const emotionAnalysisSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  modality:   { type: String, enum: ['text','audio','facial','fusion'], required: true },
  input_data: { text: String, audio_file: String, image_file: String },
  results: {
    emotions:          mongoose.Schema.Types.Mixed,
    dominant_emotion:  String,
    confidence:        Number,
    sentiment:         { label: String, score: Number },
    risk_level:        String,
    explanation:       String,
    shap_features:     mongoose.Schema.Types.Mixed,
    audio_features:    mongoose.Schema.Types.Mixed,
  },
  model_used:  String,
  processing_time_ms: Number,
}, { timestamps: true });

// ── Chat Message ──────────────────────────────────────────────────────────────
const chatMessageSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role:       { type: String, enum: ['user','assistant'], required: true },
  content:    { type: String, required: true },
  sentiment:  String,
  intent:     String,
  session_id: String,
  tokens_used: Number,
}, { timestamps: true });

// ── Alert ─────────────────────────────────────────────────────────────────────
const alertSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:      { type: String, enum: ['mood_drop','high_stress','crisis','anomaly','inactivity','milestone'] },
  severity:  { type: String, enum: ['info','warning','critical'], default: 'info' },
  message:   String,
  data:      mongoose.Schema.Types.Mixed,
  resolved:  { type: Boolean, default: false },
  resolved_at: Date,
  resolved_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// ── Report ────────────────────────────────────────────────────────────────────
const reportSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  period:     { type: String, enum: ['week','month','quarter','custom'] },
  date_from:  Date,
  date_to:    Date,
  summary:    String,
  metrics: {
    avg_mood: Number, avg_stress: Number, total_sessions: Number,
    emotion_distribution: mongoose.Schema.Types.Mixed,
    trend: String, risk_level: String,
  },
  ai_narrative: String,
  file_path: String,
}, { timestamps: true });

module.exports = {
  User:            mongoose.model('User',            userSchema),
  LoginLog:        mongoose.model('LoginLog',        loginLogSchema),
  Assessment:      mongoose.model('Assessment',      assessmentSchema),
  MoodEntry:       mongoose.model('MoodEntry',       moodSchema),
  EmotionAnalysis: mongoose.model('EmotionAnalysis', emotionAnalysisSchema),
  ChatMessage:     mongoose.model('ChatMessage',     chatMessageSchema),
  Alert:           mongoose.model('Alert',           alertSchema),
  Report:          mongoose.model('Report',          reportSchema),
};
