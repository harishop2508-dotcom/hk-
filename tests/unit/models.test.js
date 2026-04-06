const mongoose = require('mongoose');
const { User, MoodEntry, Alert } = require('../../backend/models');

describe('User Model Validation', () => {
  test('defaults role to user', () => {
    const u = new User({ name:'A', email:'a@test.com', password:'pass123' });
    expect(u.role).toBe('user');
  });
  test('defaults isActive to true', () => {
    const u = new User({ name:'A', email:'a@test.com', password:'pass123' });
    expect(u.isActive).toBe(true);
  });
  test('requires name field', () => {
    const u = new User({ email:'a@test.com', password:'pass123' });
    const e = u.validateSync();
    expect(e).toBeDefined();
  });
});

describe('Alert Model Validation', () => {
  test('defaults resolved to false', () => {
    const a = new Alert({ user: new mongoose.Types.ObjectId(), type:'mood_drop', message:'Test' });
    expect(a.resolved).toBe(false);
  });
});
