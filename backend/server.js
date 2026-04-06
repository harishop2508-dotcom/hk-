/**
 * MindGuard Backend API Server v2.0
 * Node.js + Express + MongoDB (Local + Atlas)
 * JWT Auth + Socket.io + Rate Limiting + Helmet
 */
'use strict';
// Fetch polyfill for Node < 18
if (!globalThis.fetch) { try { globalThis.fetch = require('node-fetch'); } catch {} }


require('dotenv').config();
const express   = require('express');
const http      = require('http');
const cors      = require('cors');
const helmet    = require('helmet');
const morgan    = require('morgan');
const mongoose  = require('mongoose');
const jwt       = require('jsonwebtoken');
const bcrypt    = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { Server }= require('socket.io');

const app    = express();
const server = http.createServer(app);

// ── Socket.io ─────────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET','POST'] },
  transports: ['websocket','polling'],
});
app.set('io', io);
io.on('connection', socket => {
  socket.on('join_room', userId => socket.join(userId));
  socket.on('disconnect', ()=>{});
});

// ── Security middleware ───────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(morgan('dev'));

// ── Rate limiting ─────────────────────────────────────────────────
const authLimit = rateLimit({ windowMs:15*60*1000, max:30, message:{message:'Too many requests'} });
const apiLimit  = rateLimit({ windowMs:60*1000,    max:300 });
app.use('/api/auth', authLimit);
app.use('/api',      apiLimit);

// ── MongoDB connection ────────────────────────────────────────────
async function connectDB() {
  const cloud = process.env.MONGO_URI_CLOUD;
  const local = process.env.MONGO_URI_LOCAL || 'mongodb://localhost:27017/mindguard';
  const opts  = { serverSelectionTimeoutMS: 5000 };

  if (cloud && !cloud.includes('<user>')) {
    try {
      await mongoose.connect(cloud, opts);
      console.log('✅ MongoDB Atlas connected (cloud sync active)');
      return;
    } catch(e) { console.warn('⚠️  Atlas failed:', e.message); }
  }
  try {
    await mongoose.connect(local, opts);
    console.log('✅ MongoDB Local connected');
  } catch(e) {
    console.warn('⚠️  MongoDB unavailable — demo mode');
  }
}

// ── Schemas ───────────────────────────────────────────────────────
const UserSchema = new mongoose.Schema({
  name:     { type:String, required:true, trim:true },
  email:    { type:String, required:true, unique:true, lowercase:true, trim:true },
  password: { type:String, required:true, minlength:6 },
  role:     { type:String, enum:['user','admin'], default:'user' },
  isActive: { type:Boolean, default:true },
  avatar:   String,
  stats:    { total_sessions:{type:Number,default:0}, streak_days:{type:Number,default:0}, points:{type:Number,default:0}, badges:[String], last_active:Date },
  profile:  { age:Number, gender:String, occupation:String },
}, { timestamps:true });

UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
UserSchema.methods.comparePassword = function(pwd) { return bcrypt.compare(pwd, this.password); };

const User = mongoose.model('User', UserSchema);

const EmotionSchema = new mongoose.Schema({
  user:    { type:mongoose.Schema.Types.ObjectId, ref:'User', required:true },
  modality:{ type:String, enum:['text','audio','facial','fusion','behavioral'] },
  emotion: String, confidence:Number, emotions:mongoose.Schema.Types.Mixed,
  riskLevel:String, transcript:String, explanation:String, model:String,
}, { timestamps:true });
const EmotionAnalysis = mongoose.model('EmotionAnalysis', EmotionSchema);

const ChatSchema = new mongoose.Schema({
  user:    { type:mongoose.Schema.Types.ObjectId, ref:'User', required:true },
  role:    { type:String, enum:['user','assistant'] },
  content: String, sentiment:String, sessionId:String,
}, { timestamps:true });
const ChatMessage = mongoose.model('ChatMessage', ChatSchema);

const MoodSchema = new mongoose.Schema({
  user:    { type:mongoose.Schema.Types.ObjectId, ref:'User', required:true },
  score:   { type:Number, min:1, max:10 },
  emotion: String, note:String, tags:[String], date:{ type:Date, default:Date.now },
}, { timestamps:true });
const MoodEntry = mongoose.model('MoodEntry', MoodSchema);

const AssessmentSchema = new mongoose.Schema({
  user:    { type:mongoose.Schema.Types.ObjectId, ref:'User', required:true },
  type:    { type:String, default:'PHQ-9' },
  totalScore:Number, severity:String, riskLevel:String, responses:mongoose.Schema.Types.Mixed,
}, { timestamps:true });
const Assessment = mongoose.model('Assessment', AssessmentSchema);

const AlertSchema = new mongoose.Schema({
  user:     { type:mongoose.Schema.Types.ObjectId, ref:'User', required:true },
  type:     String, severity:String, message:String,
  resolved: { type:Boolean, default:false },
}, { timestamps:true });
const Alert = mongoose.model('Alert', AlertSchema);

// ── JWT helper ───────────────────────────────────────────────────
const signToken = id => jwt.sign({id}, process.env.JWT_SECRET||'mindguard_secret_2026', { expiresIn:'7d' });
const protect   = async (req,res,next) => {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({message:'No token'});
  try {
    const decoded = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET||'mindguard_secret_2026');
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({message:'User not found'});
    next();
  } catch { res.status(401).json({message:'Invalid token'}); }
};
const adminOnly = (req,res,next) => req.user?.role==='admin' ? next() : res.status(403).json({message:'Admin only'});

// ══════════════════════════════════════════════════════════════════
// AUTH ROUTES
// ══════════════════════════════════════════════════════════════════
app.post('/api/auth/register', async(req,res)=>{
  try {
    const{name,email,password,role}=req.body;
    if (await User.findOne({email})) return res.status(400).json({message:'Email already registered'});
    const user = await User.create({name,email,password,role:role==='admin'?'admin':'user'});
    res.status(201).json({token:signToken(user._id),user:{_id:user._id,name:user.name,email:user.email,role:user.role,createdAt:user.createdAt}});
  } catch(e) { res.status(500).json({message:e.message}); }
});

app.post('/api/auth/login', async(req,res)=>{
  try {
    const{email,password}=req.body;
    const user=await User.findOne({email});
    if (!user||!(await user.comparePassword(password))) return res.status(401).json({message:'Invalid credentials'});
    if (!user.isActive) return res.status(403).json({message:'Account deactivated'});
    user.stats.last_active=new Date();
    await user.save({validateBeforeSave:false});
    res.json({token:signToken(user._id),user:{_id:user._id,name:user.name,email:user.email,role:user.role,createdAt:user.createdAt,stats:user.stats}});
  } catch(e) { res.status(500).json({message:e.message}); }
});

app.get('/api/auth/me', protect, (req,res) => res.json({user:req.user}));

app.put('/api/auth/profile', protect, async(req,res)=>{
  try {
    const user=await User.findByIdAndUpdate(req.user._id,{name:req.body.name},{new:true}).select('-password');
    res.json({user});
  } catch(e) { res.status(500).json({message:e.message}); }
});

// ══════════════════════════════════════════════════════════════════
// ANALYSIS ROUTES
// ══════════════════════════════════════════════════════════════════
app.post('/api/analyses', protect, async(req,res)=>{
  try {
    const rec=await EmotionAnalysis.create({user:req.user._id,...req.body});
    // Auto-alert on high risk
    if(req.body.riskLevel==='high'){
      await Alert.create({user:req.user._id,type:'high_risk',severity:'critical',message:`High-risk emotion detected: ${req.body.emotion}`});
      req.app.get('io')?.to('admin').emit('crisis_alert',{userId:req.user._id,userName:req.user.name,emotion:req.body.emotion});
    }
    await User.findByIdAndUpdate(req.user._id,{$inc:{'stats.total_sessions':1,'stats.points':10}});
    res.json(rec);
  } catch(e) { res.status(500).json({message:e.message}); }
});

app.get('/api/analyses', protect, async(req,res)=>{
  try {
    const data=await EmotionAnalysis.find({user:req.user._id}).sort({createdAt:-1}).limit(100);
    res.json({data,total:data.length});
  } catch(e) { res.status(500).json({message:e.message}); }
});

// ══════════════════════════════════════════════════════════════════
// CHAT ROUTES
// ══════════════════════════════════════════════════════════════════
app.post('/api/chat', protect, async(req,res)=>{
  try {
    const{role,content,sentiment}=req.body;
    const msg=await ChatMessage.create({user:req.user._id,role,content,sentiment});
    if (role==='user'&&['suicide','kill myself','harm myself'].some(w=>content.toLowerCase().includes(w))) {
      await Alert.create({user:req.user._id,type:'crisis',severity:'critical',message:`Crisis detected in chat: "${content.slice(0,50)}"`});
    }
    res.json(msg);
  } catch(e) { res.status(500).json({message:e.message}); }
});

app.get('/api/chat/history', protect, async(req,res)=>{
  try {
    const msgs=await ChatMessage.find({user:req.user._id}).sort({createdAt:1}).limit(200);
    res.json({messages:msgs});
  } catch(e) { res.status(500).json({message:e.message}); }
});

app.delete('/api/chat/history', protect, async(req,res)=>{
  try { await ChatMessage.deleteMany({user:req.user._id}); res.json({message:'Cleared'}); }
  catch(e) { res.status(500).json({message:e.message}); }
});

// ══════════════════════════════════════════════════════════════════
// MOOD ROUTES
// ══════════════════════════════════════════════════════════════════
app.post('/api/mood', protect, async(req,res)=>{
  try { const m=await MoodEntry.create({user:req.user._id,...req.body}); res.json(m); }
  catch(e) { res.status(500).json({message:e.message}); }
});

app.get('/api/mood', protect, async(req,res)=>{
  try {
    const moods=await MoodEntry.find({user:req.user._id}).sort({date:-1}).limit(100);
    res.json({moods});
  } catch(e) { res.status(500).json({message:e.message}); }
});

// ══════════════════════════════════════════════════════════════════
// ASSESSMENTS
// ══════════════════════════════════════════════════════════════════
app.post('/api/assessments', protect, async(req,res)=>{
  try { const a=await Assessment.create({user:req.user._id,...req.body}); res.json(a); }
  catch(e) { res.status(500).json({message:e.message}); }
});

app.get('/api/assessments', protect, async(req,res)=>{
  try {
    const data=await Assessment.find({user:req.user._id}).sort({createdAt:-1});
    res.json({data});
  } catch(e) { res.status(500).json({message:e.message}); }
});

// ══════════════════════════════════════════════════════════════════
// ALERTS
// ══════════════════════════════════════════════════════════════════
app.get('/api/alerts', protect, async(req,res)=>{
  try { const data=await Alert.find({user:req.user._id,resolved:false}).sort({createdAt:-1}); res.json({data}); }
  catch(e) { res.status(500).json({message:e.message}); }
});

app.put('/api/alerts/:id/resolve', protect, async(req,res)=>{
  try { await Alert.findByIdAndUpdate(req.params.id,{resolved:true}); res.json({message:'Resolved'}); }
  catch(e) { res.status(500).json({message:e.message}); }
});

// ══════════════════════════════════════════════════════════════════
// ADMIN ROUTES
// ══════════════════════════════════════════════════════════════════
app.get('/api/admin/stats', protect, adminOnly, async(req,res)=>{
  try {
    const[users,analyses,chats,moods,alerts]=await Promise.all([
      User.countDocuments(),EmotionAnalysis.countDocuments(),ChatMessage.countDocuments(),MoodEntry.countDocuments(),Alert.countDocuments({resolved:false}),
    ]);
    res.json({total_users:users,total_analyses:analyses,total_chats:chats,total_moods:moods,open_alerts:alerts,
      db_type:mongoose.connection.readyState===1?'connected':'demo',uptime_s:Math.round(process.uptime()),
    });
  } catch(e) { res.status(500).json({message:e.message}); }
});

app.get('/api/admin/users', protect, adminOnly, async(req,res)=>{
  try {
    const{page=1,limit=20,search=''}=req.query;
    const q=search?{$or:[{name:new RegExp(search,'i')},{email:new RegExp(search,'i')}]}:{};
    const [users,total]=await Promise.all([User.find(q).select('-password').sort({createdAt:-1}).skip((page-1)*limit).limit(+limit),User.countDocuments(q)]);
    res.json({users,total,pages:Math.ceil(total/limit)});
  } catch(e) { res.status(500).json({message:e.message}); }
});

app.put('/api/admin/users/:id', protect, adminOnly, async(req,res)=>{
  try { const u=await User.findByIdAndUpdate(req.params.id,{isActive:req.body.isActive,role:req.body.role},{new:true}).select('-password'); res.json({user:u}); }
  catch(e) { res.status(500).json({message:e.message}); }
});

app.get('/api/admin/datasets', protect, adminOnly, async(req,res)=>{
  try {
    const[u,a,c,m,al]=await Promise.all([User.countDocuments(),EmotionAnalysis.countDocuments(),ChatMessage.countDocuments(),MoodEntry.countDocuments(),Alert.countDocuments()]);
    res.json({collections:[
      {name:'users',count:u},{name:'emotion_analyses',count:a},{name:'chat_messages',count:c},{name:'mood_entries',count:m},{name:'alerts',count:al},
    ],total:u+a+c+m+al,sync_status:mongoose.connection.readyState===1?'synced':'local'});
  } catch(e) { res.status(500).json({message:e.message}); }
});

app.get('/api/admin/health', protect, adminOnly, (_req,res)=>res.json({
  api:'healthy',db:mongoose.connection.readyState===1?'connected':'demo',
  memory:process.memoryUsage(),uptime:process.uptime(),node:process.version,
}));

// ── Health check ──────────────────────────────────────────────────
app.get('/api/health',(_req,res)=>res.json({status:'ok',uptime:process.uptime(),timestamp:new Date().toISOString(),db:mongoose.connection.readyState===1?'connected':'demo'}));

// ── Error handler ─────────────────────────────────────────────────
app.use((err,_req,res,_next)=>res.status(err.status||500).json({message:err.message||'Internal Server Error'}));

// ── Start ─────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
connectDB().then(()=>{
  server.listen(PORT,()=>console.log(`\n🚀 MindGuard API v2.0 on port ${PORT}\n   DB: ${mongoose.connection.readyState===1?'MongoDB Connected':'Demo Mode'}`));
}).catch(e=>{console.error(e);process.exit(1);});

module.exports={app,server};

// ══════════════════════════════════════════════════════════════════
// CLAUDE API PROXY — fixes CORS for browser-to-Claude calls
// All Claude API calls go through: POST /api/claude/proxy
// ══════════════════════════════════════════════════════════════════
app.post('/api/claude/proxy', async (req, res) => {
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
        'x-api-key': process.env.ANTHROPIC_API_KEY || '',
      },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: { message: err.message } });
  }
});
