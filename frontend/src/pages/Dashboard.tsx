import React, { useMemo, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart, Area, BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, PieChart, Pie,
} from 'recharts';
import {
  Heart, Activity, MessageSquare, AlertTriangle, TrendingUp, ClipboardList,
  Calendar, Brain, Mic, Camera, Layers, MousePointer, Flame, Zap, BarChart3,
  ArrowUp, ArrowDown, Star, Shield, Target, Wifi,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useUserDB } from '../store/mockDB';

const EC:Record<string,string>={joy:'#fbbf24',sadness:'#60a5fa',anger:'#f87171',fear:'#a78bfa',surprise:'#34d399',disgust:'#fb923c',neutral:'#94a3b8'};

const TT=({active,payload,label}:any)=>{
  if(!active||!payload?.length) return null;
  return(
    <div className="rounded-xl p-3 text-xs shadow-xl" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
      <p className="mb-1.5 font-semibold" style={{color:'var(--text-2)'}}>{label}</p>
      {payload.map((p:any)=>(
        <p key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full inline-block" style={{background:p.stroke||p.fill||'var(--accent)'}}/>
          <span style={{color:'var(--text-2)'}}>{p.name}:</span>
          <span className="font-mono font-semibold" style={{color:'var(--text-1)'}}>{typeof p.value==='number'?p.value.toFixed(1):p.value}</span>
        </p>
      ))}
    </div>
  );
};

const CARD_VARIANTS = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i:number) => ({ opacity:1, y:0, transition:{ delay:i*0.07, duration:0.4, ease:'easeOut' } }),
};

function StatCard({ label, value, sub, icon:Icon, color, trend, trendUp, delay=0 }:any) {
  return (
    <motion.div custom={delay} initial="hidden" animate="visible" variants={CARD_VARIANTS}
      className="rounded-xl p-4 flex flex-col gap-2.5 relative overflow-hidden"
      style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
      <div className="absolute inset-0 opacity-5 pointer-events-none" style={{background:`radial-gradient(circle at 100% 0%, ${color}, transparent 60%)`}}/>
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-xs font-medium" style={{color:'var(--text-3)'}}>{label}</p>
          <p className="text-2xl font-display font-bold mt-1" style={{color}}>{value}</p>
          {sub&&<p className="text-xs mt-0.5" style={{color:'var(--text-3)'}}>{sub}</p>}
        </div>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:`${color}18`,border:`1px solid ${color}35`}}>
          <Icon className="w-5 h-5" style={{color}}/>
        </div>
      </div>
      {trend!==undefined&&(
        <div className="flex items-center gap-1.5 text-xs relative z-10" style={{color:trendUp?'var(--emerald)':'var(--coral)'}}>
          {trendUp?<ArrowUp className="w-3 h-3"/>:<ArrowDown className="w-3 h-3"/>}
          <span className="font-semibold">{trend}%</span>
          <span style={{color:'var(--text-3)'}}>vs last week</span>
        </div>
      )}
    </motion.div>
  );
}

const QUICK_ACTIONS = [
  {label:'PHQ-9 Assessment',  icon:ClipboardList, to:'/assessment',          color:'var(--accent)',  desc:'Start screening'},
  {label:'AI Chatbot',        icon:MessageSquare, to:'/chatbot',             color:'var(--pulse)',   desc:'Get support now'},
  {label:'Log Mood',          icon:Calendar,      to:'/mood',                color:'var(--emerald)', desc:'Track your day'},
  {label:'Text Analysis',     icon:Brain,         to:'/analyze/text',        color:'var(--amber)',   desc:'Analyse emotions'},
  {label:'Voice Analysis',    icon:Mic,           to:'/analyze/audio',       color:'#ec4899',       desc:'Speech emotion'},
  {label:'Facial Detection',  icon:Camera,        to:'/analyze/facial',      color:'var(--emerald)', desc:'Live camera AI'},
  {label:'Behavioural Log',   icon:MousePointer,  to:'/analyze/behavioral',  color:'var(--pulse)',   desc:'Daily habits'},
  {label:'View Reports',      icon:BarChart3,     to:'/reports',             color:'#06b6d4',       desc:'Analytics'},
];

export default function Dashboard() {
  const { user }   = useAuthStore();
  const { db }     = useUserDB();
  const navigate   = useNavigate();
  const [now,setNow]=useState(new Date());

  useEffect(()=>{const t=setInterval(()=>setNow(new Date()),60000);return()=>clearInterval(t);},[]);

  const moods     = db.moods;
  const analyses  = db.emotionAnalysis;
  const chats     = db.chats.filter(c=>c.role==='user');
  const isNew     = db.sessionCount===0;
  const avgMood   = moods.length?(moods.reduce((a,m)=>a+m.score,0)/moods.length):0;
  const negAnas   = analyses.filter(a=>['sad','angry','fearful','disgusted'].includes(a.emotion));
  const stressIdx = analyses.length?(negAnas.length/analyses.length*10):0;

  // 7-day mood chart
  const moodChart = useMemo(()=>{
    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    return days.map((d,i)=>{
      const dayMoods=moods.filter(m=>new Date(m.date).getDay()===(i+1)%7);
      return{day:d,mood:dayMoods.length?parseFloat((dayMoods.reduce((a,m)=>a+m.score,0)/dayMoods.length).toFixed(1)):null};
    });
  },[moods]);

  // Emotion pie
  const emotionPie = useMemo(()=>{
    const cnt:Record<string,number>={};
    analyses.forEach(a=>{cnt[a.emotion]=(cnt[a.emotion]||0)+1;});
    return Object.entries(cnt).map(([name,value])=>({name,value,fill:EC[name]||'#94a3b8'}));
  },[analyses]);

  // Activity bar
  const activityBar = useMemo(()=>[
    {name:'Text',  sessions:analyses.filter(a=>a.type==='text').length,    fill:'var(--amber)'},
    {name:'Audio', sessions:analyses.filter(a=>a.type==='audio').length,   fill:'#ec4899'},
    {name:'Facial',sessions:analyses.filter(a=>a.type==='facial').length,  fill:'var(--emerald)'},
    {name:'Fusion',sessions:analyses.filter(a=>a.type==='fusion').length,  fill:'var(--pulse)'},
    {name:'Chat',  sessions:chats.length,                                   fill:'var(--accent)'},
  ],[db]);

  // Radar
  const radarData = useMemo(()=>{
    const joy=analyses.filter(a=>a.emotion==='joy').length/(analyses.length||1);
    const neg=negAnas.length/(analyses.length||1);
    return[
      {subject:'Joy',    A:Math.round(joy*100)},
      {subject:'Calm',   A:Math.round((1-neg)*80)},
      {subject:'Energy', A:Math.round(50+joy*30)},
      {subject:'Focus',  A:Math.round(60-neg*20)},
      {subject:'Social', A:Math.round(40+joy*40)},
      {subject:'Sleep',  A:moods.length?Math.round(avgMood*8):50},
    ];
  },[analyses,moods]);

  const wellnessScore = Math.max(0,Math.min(100,Math.round(avgMood*10+Math.max(0,50-stressIdx*5))));
  const greeting = now.getHours()<12?'Good morning':'now.getHours()<17?\'Good afternoon\'':'Good evening';

  return (
    <div className="p-6 space-y-5 min-h-full" style={{background:'var(--void)'}}>

      {/* Header */}
      <motion.div initial={{opacity:0,y:-12}} animate={{opacity:1,y:0}} className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold" style={{color:'var(--text-1)'}}>
            {greeting}, <span style={{color:'var(--accent)'}}>{user?.name?.split(' ')[0]}</span>
            {isNew&&' 👋'}
          </h1>
          <p className="text-sm mt-0.5" style={{color:'var(--text-2)'}}>
            {isNew?'Start your first session to build your wellness profile.':'Your AI-powered mental wellness overview.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono" style={{background:'var(--panel)',border:'1px solid var(--border)',color:'var(--text-3)'}}>
            <Wifi className="w-3 h-3" style={{color:'var(--emerald)'}}/>
            <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{background:'var(--emerald)'}}/>
            AI Online
          </div>
          {user?.role==='admin'&&(
            <button onClick={()=>navigate('/admin')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold" style={{background:'var(--coral)15',border:'1px solid var(--coral)30',color:'var(--coral)'}}>
              <Shield className="w-3 h-3"/>Admin Panel
            </button>
          )}
        </div>
      </motion.div>

      {/* Onboarding for new users */}
      {isNew&&(
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}
          className="rounded-2xl p-5 flex items-center gap-5" style={{background:'linear-gradient(135deg,var(--accent)08,var(--pulse)08)',border:'1px solid var(--accent)25'}}>
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0" style={{background:'var(--accent)18',border:'2px solid var(--accent)40'}}>
            <Brain className="w-7 h-7" style={{color:'var(--accent)'}}/>
          </div>
          <div className="flex-1">
            <p className="font-display font-bold text-sm" style={{color:'var(--text-1)'}}>Welcome to MindGuard AI 🧠</p>
            <p className="text-xs mt-1 leading-relaxed" style={{color:'var(--text-2)'}}>
              Your AI-powered mental health companion. Start with an assessment, log your mood, or chat with Claude AI to begin your wellness journey.
            </p>
          </div>
          <div className="flex flex-col gap-2 flex-shrink-0">
            <button onClick={()=>navigate('/assessment')} className="px-4 py-2 rounded-lg text-xs font-semibold" style={{background:'var(--accent)',color:'var(--void)'}}>
              Start Assessment
            </button>
            <button onClick={()=>navigate('/chatbot')} className="px-4 py-2 rounded-lg text-xs font-semibold" style={{background:'var(--panel)',border:'1px solid var(--border)',color:'var(--text-2)'}}>
              Open Chatbot
            </button>
          </div>
        </motion.div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Wellness Score"   value={isNew?'—':wellnessScore+'/100'} sub={isNew?'Complete a session':'AI composite score'} icon={Heart}         color="var(--accent)"  trend={isNew?undefined:5.2}  trendUp delay={0}/>
        <StatCard label="Total Sessions"   value={db.sessionCount}                  sub="All-time AI interactions"                        icon={Activity}      color="var(--emerald)" delay={1}/>
        <StatCard label="Chat Messages"    value={chats.length}                     sub="AI conversations"                                icon={MessageSquare} color="var(--pulse)"   delay={2}/>
        <StatCard label="Active Alerts"    value={db.alerts.filter(a=>!a.resolved).length} sub="Require attention"                       icon={AlertTriangle} color="var(--amber)"   delay={3}/>
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-3 gap-4">
        {/* Mood trend */}
        <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.3}}
          className="col-span-2 rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-display font-semibold" style={{color:'var(--text-1)'}}>Weekly Mood Trend</h2>
            {moods.length===0&&<span className="text-xs" style={{color:'var(--text-3)'}}>Log moods to see your trend</span>}
          </div>
          {moods.length>=2?(
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={moodChart}>
                <defs>
                  <linearGradient id="mG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="var(--accent)" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                <XAxis dataKey="day" tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false}/>
                <YAxis domain={[0,10]} tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false}/>
                <Tooltip content={<TT/>}/>
                <Area type="monotone" dataKey="mood" stroke="var(--accent)" fill="url(#mG)" strokeWidth={2.5} name="Mood" dot={{fill:'var(--accent)',r:3,strokeWidth:0}} connectNulls={false}/>
              </AreaChart>
            </ResponsiveContainer>
          ):(
            <div className="h-48 flex flex-col items-center justify-center gap-3" style={{color:'var(--text-3)'}}>
              <Calendar className="w-8 h-8 opacity-20"/>
              <p className="text-sm">No mood data yet</p>
              <button onClick={()=>navigate('/mood')} className="px-3 py-1.5 rounded-lg text-xs font-semibold" style={{background:'var(--emerald)15',border:'1px solid var(--emerald)30',color:'var(--emerald)'}}>Log First Mood</button>
            </div>
          )}
        </motion.div>

        {/* Wellness Radar */}
        <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.4}}
          className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <h2 className="text-sm font-display font-semibold mb-3" style={{color:'var(--text-1)'}}>Wellness Radar</h2>
          {analyses.length>0?(
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="var(--border)"/>
                <PolarAngleAxis dataKey="subject" tick={{fill:'var(--text-2)',fontSize:10}}/>
                <Radar dataKey="A" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.15} strokeWidth={2}/>
              </RadarChart>
            </ResponsiveContainer>
          ):(
            <div className="h-48 flex flex-col items-center justify-center gap-2" style={{color:'var(--text-3)'}}>
              <TrendingUp className="w-8 h-8 opacity-20"/>
              <p className="text-xs text-center">Run analyses to see<br/>your wellness profile</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-3 gap-4">
        {/* Activity */}
        <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.5}}
          className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <h2 className="text-sm font-display font-semibold mb-3" style={{color:'var(--text-1)'}}>AI Module Usage</h2>
          {activityBar.some(b=>b.sessions>0)?(
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={activityBar}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                <XAxis dataKey="name" tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false} allowDecimals={false}/>
                <Tooltip content={<TT/>}/>
                <Bar dataKey="sessions" radius={[4,4,0,0]} name="Sessions">
                  {activityBar.map((entry,i)=><Cell key={i} fill={entry.fill}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ):(
            <div className="h-36 flex items-center justify-center" style={{color:'var(--text-3)'}}><p className="text-xs">No sessions yet</p></div>
          )}
        </motion.div>

        {/* Emotion pie */}
        <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.55}}
          className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <h2 className="text-sm font-display font-semibold mb-3" style={{color:'var(--text-1)'}}>Emotion Distribution</h2>
          {emotionPie.length>0?(
            <>
              <ResponsiveContainer width="100%" height={120}>
                <PieChart>
                  <Pie data={emotionPie} dataKey="value" cx="50%" cy="50%" innerRadius={30} outerRadius={52} paddingAngle={2}>
                    {emotionPie.map((e,i)=><Cell key={i} fill={e.fill}/>)}
                  </Pie>
                  <Tooltip formatter={(v:any,n:any)=>[`${v} sessions`,n]}/>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1 mt-1">
                {emotionPie.slice(0,4).map(e=>(
                  <div key={e.name} className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{background:e.fill}}/>
                    <span className="flex-1 capitalize" style={{color:'var(--text-2)'}}>{e.name}</span>
                    <span className="font-mono" style={{color:'var(--text-3)'}}>{e.value}</span>
                  </div>
                ))}
              </div>
            </>
          ):(
            <div className="h-36 flex items-center justify-center" style={{color:'var(--text-3)'}}><p className="text-xs text-center">Run emotion analyses<br/>to see distribution</p></div>
          )}
        </motion.div>

        {/* Quick Actions */}
        <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.6}}
          className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <h2 className="text-sm font-display font-semibold mb-3" style={{color:'var(--text-1)'}}>Quick Actions</h2>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_ACTIONS.slice(0,6).map(a=>(
              <button key={a.label} onClick={()=>navigate(a.to)}
                className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-all group"
                style={{background:'var(--void)',border:'1px solid var(--border)'}}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{background:`color-mix(in srgb,${a.color} 15%,transparent)`,border:`1px solid ${a.color}35`}}>
                  <a.icon className="w-3.5 h-3.5" style={{color:a.color}}/>
                </div>
                <span className="text-[10px] text-center leading-tight font-medium" style={{color:'var(--text-2)'}}>{a.label}</span>
              </button>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Points & streak */}
      {db.points>0&&(
        <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:0.7}}
          className="flex items-center gap-4 p-4 rounded-xl" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4" style={{color:'var(--amber)'}}/><span className="text-sm font-bold" style={{color:'var(--amber)'}}>{db.points} XP</span>
          </div>
          <div className="h-4 w-px" style={{background:'var(--border)'}}/>
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4" style={{color:'var(--coral)'}}/><span className="text-sm font-bold" style={{color:'var(--coral)'}}>{db.streak}-day streak</span>
          </div>
          <div className="h-4 w-px" style={{background:'var(--border)'}}/>
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4" style={{color:'var(--pulse)'}}/><span className="text-sm font-bold" style={{color:'var(--pulse)'}}>{db.emotionAnalysis.length} analyses</span>
          </div>
          <div className="flex-1"/>
          <span className="text-xs font-mono" style={{color:'var(--text-3)'}}>Last active: {new Date().toLocaleDateString()}</span>
        </motion.div>
      )}
    </div>
  );
}
