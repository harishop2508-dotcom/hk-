/**
 * Database Seed Script
 * Usage: cd backend && node scripts/seed.js
 */
require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const { User, Assessment, MoodEntry, ChatMessage, Alert } = require('../models');

const MONGO_URI = process.env.MONGO_URI_LOCAL || 'mongodb://localhost:27017/mindguard';

const EMOTIONS = ['joy','sadness','anger','fear','surprise','disgust','neutral'];

async function seed() {
  console.log('🌱 Connecting to MongoDB...');
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected');

  // Clear
  await Promise.all([User.deleteMany({}), Assessment.deleteMany({}), MoodEntry.deleteMany({}), ChatMessage.deleteMany({}), Alert.deleteMany({})]);
  console.log('🧹 Cleared existing data');

  // Admin
  const admin = await User.create({ name:'Admin User', email:'admin@demo.com', password:'password123', role:'admin' });
  // Demo user
  const user  = await User.create({ name:'Demo User', email:'user@demo.com', password:'password123', role:'user', stats:{total_sessions:48,streak_days:7,points:340,badges:['first_assessment','week_streak']} });

  // Extra users
  const names = ['Alice Johnson','Bob Smith','Carol Davis','David Wilson','Emma Brown'];
  const users = await Promise.all(names.map((name,i) =>
    User.create({ name, email:`user${i+1}@demo.com`, password:'password123', role:'user' })
  ));

  // Mood entries
  const moodEntries = [];
  for (let i=0; i<30; i++) {
    const d = new Date(); d.setDate(d.getDate()-i);
    moodEntries.push({ user:user._id, score:Math.floor(Math.random()*4)+6, emotion:EMOTIONS[Math.floor(Math.random()*7)], note:'Daily mood log', date:d });
  }
  await MoodEntry.insertMany(moodEntries);

  // Assessments
  await Assessment.create({ user:user._id, type:'PHQ-9', responses:[{question:'Little interest',answer:1},{question:'Feeling down',answer:2}], scores:{total:8,depression:8,anxiety:5,stress:12,severity:'mild'}, risk_level:'low' });

  // Alerts
  await Alert.insertMany([
    { user:user._id, type:'mood_drop',  severity:'warning',  message:'Mood score dropped below 5 for 3 consecutive days' },
    { user:user._id, type:'high_stress',severity:'warning',  message:'Elevated stress patterns detected in recent assessments' },
    { user:user._id, type:'milestone',  severity:'info',     message:'Congratulations! 7-day streak achieved', resolved:true },
  ]);

  // Chat messages
  await ChatMessage.insertMany([
    { user:user._id, role:'user',      content:"I've been feeling stressed lately", sentiment:'negative' },
    { user:user._id, role:'assistant', content:"I understand. Stress can be overwhelming. Would you like to try a breathing exercise?", sentiment:'neutral' },
    { user:user._id, role:'user',      content:'That sounds helpful, yes', sentiment:'positive' },
  ]);

  console.log(`\n✅ Seed complete!`);
  console.log(`   Admin:  admin@demo.com / password123`);
  console.log(`   User:   user@demo.com  / password123`);
  console.log(`   Extra:  user1-5@demo.com / password123`);
  await mongoose.disconnect();
}

seed().catch(e => { console.error(e); process.exit(1); });
