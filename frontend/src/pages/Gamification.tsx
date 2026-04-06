import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Zap, Trophy, Star, Flame, Target, Brain, Calendar, MessageSquare, Camera, FileText } from 'lucide-react';
import { useUserDB } from '../store/mockDB';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

/* ── Badge definitions ─────────────────────────────────────────── */
const BADGE_DEFS = [
  {id:'first_login',    icon:'🚀',name:'First Step',      desc:'Logged in for the first time',               color:'#00d4ff', check:(db:any)=>true},
  {id:'first_session',  icon:'⭐',name:'Self-Aware',      desc:'Completed first AI analysis',                color:'#7c3aed', check:(db:any)=>db.sessionCount>=1},
  {id:'mood_3',         icon:'😊',name:'Mood Tracker',    desc:'Logged 3 mood entries',                      color:'#10b981', check:(db:any)=>db.moods.length>=3},
  {id:'chat_5',         icon:'💬',name:'Good Listener',   desc:'5 chatbot conversations',                    color:'#f59e0b', check:(db:any)=>db.chats.filter((c:any)=>c.role==='user').length>=5},
  {id:'facial_1',       icon:'📸',name:'Face Reader',     desc:'First facial emotion analysis',              color:'#34d399', check:(db:any)=>db.emotionAnalysis.filter((e:any)=>e.type==='facial').length>=1},
  {id:'text_3',         icon:'📝',name:'Word Whiz',       desc:'3 text emotion analyses',                    color:'#fbbf24', check:(db:any)=>db.emotionAnalysis.filter((e:any)=>e.type==='text').length>=3},
  {id:'mood_7',         icon:'🔥',name:'Week Warrior',    desc:'7 mood logs — one week streak!',             color:'#ef4444', check:(db:any)=>db.moods.length>=7},
  {id:'sessions_10',    icon:'💎',name:'Dedicated',       desc:'10 total AI sessions',                       color:'#a78bfa', check:(db:any)=>db.sessionCount>=10},
];

/* ── Challenge definitions ─────────────────────────────────────── */
const CHALLENGES = (db: any, navigate: Function) => [
  {title:'Log Today\'s Mood', icon:Calendar, desc:'Add a mood entry', points:10, to:'/mood',
   done:db.moods.some((m:any)=>m.date===new Date().toISOString().split('T')[0]), progress:db.moods.some((m:any)=>m.date===new Date().toISOString().split('T')[0])?1:0, total:1},
  {title:'Text Analysis',     icon:FileText, desc:'Analyse a text entry',           points:15, to:'/analyze/text',    done:db.emotionAnalysis.filter((e:any)=>e.type==='text').length>=1,   progress:Math.min(db.emotionAnalysis.filter((e:any)=>e.type==='text').length,1), total:1},
  {title:'Facial Check-in',   icon:Camera,   desc:'Use live facial detection',       points:20, to:'/analyze/facial',  done:db.emotionAnalysis.filter((e:any)=>e.type==='facial').length>=1,  progress:Math.min(db.emotionAnalysis.filter((e:any)=>e.type==='facial').length,1), total:1},
  {title:'AI Chat Session',   icon:MessageSquare, desc:'Have 5 chatbot messages',   points:25, to:'/chatbot',         done:db.chats.filter((c:any)=>c.role==='user').length>=5,              progress:Math.min(db.chats.filter((c:any)=>c.role==='user').length,5), total:5},
  {title:'Week Streak',       icon:Flame,    desc:'7 consecutive mood logs',         points:100,to:'/mood',            done:db.moods.length>=7,                                               progress:Math.min(db.moods.length,7), total:7},
  {title:'Explorer',          icon:Brain,    desc:'Try 3 different analysis types',  points:50, to:'/dashboard',
   done:[...new Set(db.emotionAnalysis.map((e:any)=>e.type))].length>=3,
   progress:[...new Set(db.emotionAnalysis.map((e:any)=>e.type))].length, total:3},
];

export default function Gamification(){
  const {db}=useUserDB();
  const {user}=useAuthStore();
  const navigate=useNavigate();

  const points   = db.points;
  const level    = Math.floor(points/100)+1;
  const xpInLevel= points%100;
  const badges   = useMemo(()=>BADGE_DEFS.map(b=>({...b,earned:b.check(db)})),[db]);
  const earnedCount=badges.filter(b=>b.earned).length;
  const challenges=useMemo(()=>CHALLENGES(db,navigate),[db]);
  const isNew    = db.sessionCount===0;

  const LEADERBOARD=[
    {rank:1,name:user?.name||'You',  points,         badge:'🏆',isMe:true},
    {rank:2,name:'Sarah K.',         points:Math.max(points-22,0),badge:'⭐',isMe:false},
    {rank:3,name:'Mike T.',          points:Math.max(points-48,0),badge:'🌟',isMe:false},
    {rank:4,name:'Lisa M.',          points:Math.max(points-80,0),badge:'💪',isMe:false},
  ].sort((a,b)=>b.points-a.points).map((p,i)=>({...p,rank:i+1}));

  return(
    <div className="p-6 min-h-full space-y-5" style={{background:'var(--void)'}}>
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--amber)15',border:'1px solid var(--amber)40'}}>
          <Zap className="w-5 h-5" style={{color:'var(--amber)'}}/>
        </div>
        <div>
          <h1 className="font-display text-lg font-bold" style={{color:'var(--text-1)'}}>Wellness Gamification</h1>
          <p className="text-xs" style={{color:'var(--text-2)'}}>Earn XP, unlock badges, build healthy habits</p>
        </div>
      </div>

      {/* Welcome for new users */}
      {isNew && (
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}
          className="rounded-xl p-4 flex items-center gap-4" style={{background:'var(--amber)08',border:'1px solid var(--amber)30'}}>
          <span className="text-3xl">🎮</span>
          <div className="flex-1">
            <p className="text-sm font-semibold" style={{color:'var(--text-1)'}}>Start your wellness journey!</p>
            <p className="text-xs mt-0.5" style={{color:'var(--text-2)'}}>Complete daily challenges to earn XP, unlock badges and level up. Every action counts.</p>
          </div>
          <button onClick={()=>navigate('/mood')} className="px-3 py-2 rounded-lg text-xs font-semibold flex-shrink-0" style={{background:'var(--amber)20',border:'1px solid var(--amber)40',color:'var(--amber)'}}>Start Now</button>
        </motion.div>
      )}

      {/* Player card */}
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}
        className="rounded-xl p-5" style={{background:'linear-gradient(135deg, color-mix(in srgb, var(--accent) 8%, var(--panel)), color-mix(in srgb, var(--pulse) 8%, var(--panel)))',border:'1px solid var(--accent)25'}}>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{background:'var(--accent)20',border:'2px solid var(--accent)40'}}>
            <span className="text-2xl font-display font-black" style={{color:'var(--accent)'}}>{user?.name?.[0]?.toUpperCase()||'U'}</span>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="font-display font-bold" style={{color:'var(--text-1)'}}>{user?.name||'Player'}</p>
              <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{background:'var(--amber)25',border:'1px solid var(--amber)40',color:'var(--amber)'}}>Lvl {level}</span>
            </div>
            <div className="flex items-center gap-4 mt-1 text-xs" style={{color:'var(--text-3)'}}>
              <span className="flex items-center gap-1"><Zap className="w-3 h-3" style={{color:'var(--amber)'}}/>{points} XP</span>
              <span className="flex items-center gap-1"><Flame className="w-3 h-3" style={{color:'var(--coral)'}}/>{db.streak}-day streak</span>
              <span className="flex items-center gap-1"><Trophy className="w-3 h-3" style={{color:'var(--amber)'}}/>{earnedCount} badges</span>
            </div>
            <div className="mt-2">
              <div className="flex justify-between text-[10px] mb-1" style={{color:'var(--text-3)'}}>
                <span>Level {level}</span><span>{xpInLevel}/100 XP</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden border" style={{background:'var(--void)',borderColor:'var(--border)'}}>
                <motion.div initial={{width:0}} animate={{width:`${xpInLevel}%`}} transition={{duration:0.8}}
                  className="h-full rounded-full" style={{background:'linear-gradient(90deg,var(--accent),var(--pulse)'}}/>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-3 gap-4">
        {/* Badges */}
        <div className="col-span-2 rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <h3 className="text-sm font-display font-semibold mb-3 flex items-center gap-2" style={{color:'var(--text-1)'}}>
            <Trophy className="w-4 h-4" style={{color:'var(--amber)'}}/> Badges ({earnedCount}/{BADGE_DEFS.length})
          </h3>
          <div className="grid grid-cols-4 gap-3">
            {badges.map((b,i)=>(
              <motion.div key={b.id} initial={{opacity:0,scale:0.9}} animate={{opacity:b.earned?1:0.35,scale:1}} transition={{delay:i*0.05}}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl text-center"
                style={{background:'var(--void)',border:`1px solid ${b.earned?b.color+'50':'var(--border)'}`,filter:b.earned?'none':'grayscale(1)'}}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={b.earned?{background:b.color+'18',border:`1px solid ${b.color}30`}:{}}>
                  {b.icon}
                </div>
                <p className="text-[10px] font-semibold leading-tight" style={{color:b.earned?'var(--text-1)':'var(--text-3)'}}>{b.name}</p>
                {b.earned&&<span className="text-[9px]" style={{color:'var(--emerald)'}}>✓ Earned</span>}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Leaderboard */}
        <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <h3 className="text-sm font-display font-semibold mb-3 flex items-center gap-2" style={{color:'var(--text-1)'}}>
            <Star className="w-4 h-4" style={{color:'var(--amber)'}}/> Community
          </h3>
          <div className="space-y-2">
            {LEADERBOARD.map((p,i)=>(
              <div key={i} className={`flex items-center gap-2.5 p-2.5 rounded-lg`}
                style={{background:p.isMe?'var(--accent)10':'var(--void)',border:`1px solid ${p.isMe?'var(--accent)30':'var(--border)'}`}}>
                <span className="text-xs font-mono font-bold w-5 text-center" style={{color:p.rank===1?'var(--amber)':p.rank===2?'var(--text-2)':p.rank===3?'var(--amber)':'var(--text-3)'}}>#{p.rank}</span>
                <span className="text-sm">{p.badge}</span>
                <span className="text-xs flex-1 font-medium" style={{color:p.isMe?'var(--accent)':'var(--text-2)'}}>{p.name}{p.isMe?' (You)':''}</span>
                <span className="text-xs font-mono" style={{color:'var(--amber)'}}>{p.points}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Challenges */}
      <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
        <h3 className="text-sm font-display font-semibold mb-3 flex items-center gap-2" style={{color:'var(--text-1)'}}>
          <Target className="w-4 h-4" style={{color:'var(--pulse)'}}/> Challenges
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {challenges.map((c,i)=>{
            const Icon=c.icon;
            const pct=c.total>0?(c.progress/c.total)*100:0;
            return(
              <button key={i} onClick={()=>navigate(c.to)}
                className="p-3 rounded-xl text-left transition-all hover:scale-[1.02]"
                style={{background:c.done?'var(--emerald)08':'var(--void)',border:`1px solid ${c.done?'var(--emerald)30':'var(--border)'}`}}>
                <div className="flex items-start justify-between mb-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center`} style={{background:c.done?'var(--emerald)18':'var(--panel)',border:`1px solid ${c.done?'var(--emerald)30':'var(--border)'}`}}>
                    <Icon className="w-4 h-4" style={{color:c.done?'var(--emerald)':'var(--text-3)'}}/>
                  </div>
                  <span className="text-xs font-mono font-bold" style={{color:'var(--amber)'}}>+{c.points}</span>
                </div>
                <p className="text-xs font-semibold" style={{color:'var(--text-1)'}}>{c.title}</p>
                <p className="text-[10px] mb-2" style={{color:'var(--text-3)'}}>{c.desc}</p>
                <div className="h-1.5 rounded-full overflow-hidden" style={{background:'var(--border)'}}>
                  <motion.div animate={{width:`${pct}%`}} transition={{duration:0.5}}
                    className="h-full rounded-full" style={{background:c.done?'var(--emerald)':'var(--amber)'}}/>
                </div>
                <p className="text-[10px] mt-0.5" style={{color:'var(--text-3)'}}>{c.progress}/{c.total}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
