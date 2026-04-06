const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name:      { type: String, required: true, trim: true, maxlength: 100 },
  email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:  { type: String, required: true, minlength: 6 },
  role:      { type: String, enum: ['user', 'admin'], default: 'user' },
  avatar:    { type: String },
  isActive:  { type: Boolean, default: true },
  lastLogin: { type: Date },
  loginHistory: [{ timestamp: Date, ip: String, userAgent: String }],
  preferences: {
    notifications: { type: Boolean, default: true },
    dailyReminder: { type: Boolean, default: true },
  },
}, { timestamps: true });

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

UserSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

UserSchema.methods.toPublic = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.loginHistory;
  return obj;
};

module.exports = mongoose.model('User', UserSchema);
