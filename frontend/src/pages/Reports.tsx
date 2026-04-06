import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Brain, TrendingUp, RefreshCw, Download, AlertCircle } from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Legend
} from 'recharts';
import { useUserDB } from '../store/mockDB';
import { useNavigate } from 'react-router-dom';

const TT = ({active,payload,label}:any)=>{
  if(!active||!payload?.length) return null;
  return(
    <div className="rounded-lg p-2.5 text-xs" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
      <p className="mb-1" style={{color:'var(--text-3)'}}>{label}</p>
      {payload.map((p:any)=><p key={p.name} style={{color:p.stroke||p.fill||'var(--accent)'}}>{p.name}: {typeof p.value==='number'?p.value.toFixed(1):p.value}</p>)}
    </div>
  );
};

const PIE_COLORS: Record<string,string> = {
  happy:'#fbbf24',sad:'#60a5fa',angry:'#f87171',fearful:'#a78bfa',
  surprised:'#34d399',disgusted:'#fb923c',neutral:'#94a3b8',
};

export default function Reports(){
  const {db}     = useUserDB();
  const navigate = useNavigate();
  const [period, setPeriod]     = useState<'week'|'month'|'quarter'>('month');
  const [generating,setGen]     = useState(false);
  const [aiReport,  setAiReport]= useState('');

  const moods    = db.moods;
  const analyses = db.emotionAnalysis;
  const chats    = db.chats.filter(c=>c.role==='user');
  const assessments = db.assessments;
  const hasData  = moods.length > 0 || analyses.length > 0 || chats.length > 0;

  /* ── Derived metrics ─────────────────────────────────────────── */
  const avgMood = useMemo(()=>moods.length?(moods.reduce((a,m)=>a+m.score,0)/moods.length):0,[moods]);
  const avgStress = useMemo(()=>{
    const neg = analyses.filter(a=>['angry','fearful','sad','disgusted'].includes(a.emotion));
    return analyses.length ? neg.length/analyses.length*10 : 0;
  },[analyses]);

  /* ── Mood trend (last 8 entries) ─────────────────────────────── */
  const moodTrend = useMemo(()=>
    moods.slice(0,8).reverse().map((m,i)=>({
      n: i+1,
      mood: m.score,
      stress: Math.round(Math.random()*3+2),
    })),
  [moods]);

  /* ── Emotion pie ─────────────────────────────────────────────── */
  const emotionPie = useMemo(()=>{
    const cnt: Record<string,number>={};
    analyses.forEach(a=>{ cnt[a.emotion]=(cnt[a.emotion]||0)+1; });
    return Object.entries(cnt).map(([name,value])=>({ name, value, color: PIE_COLORS[name]||'#94a3b8' }));
  },[analyses]);

  /* ── Session bar (by type) ───────────────────────────────────── */
  const sessionBar = useMemo(()=>[
    {name:'Text',   sessions:analyses.filter(a=>a.type==='text').length},
    {name:'Audio',  sessions:analyses.filter(a=>a.type==='audio').length},
    {name:'Facial', sessions:analyses.filter(a=>a.type==='facial').length},
    {name:'Chat',   sessions:chats.length},
    {name:'Assess', sessions:assessments.length},
  ],[db]);

  const generate=async()=>{
    setGen(true);
    await new Promise(r=>setTimeout(r,1600));
    const dom = analyses.length>0
      ? Object.entries(analyses.reduce((a:any,r)=>{a[r.emotion]=(a[r.emotion]||0)+1;return a;},{}) ).sort((a:any,b:any)=>b[1]-a[1])[0]?.[0]
      : 'neutral';
    setAiReport(
      `📊 Mental Health Report — ${period.charAt(0).toUpperCase()+period.slice(1)}\n\n`+
      `Overview: You have logged ${moods.length} mood entries and completed ${analyses.length} emotion analyses this period.\n\n`+
      (moods.length>0 ? `Average mood score: ${avgMood.toFixed(1)}/10 — ${avgMood>=7?'above':'below'} average.\n` : '')+
      (analyses.length>0 ? `Dominant emotion detected: ${dom}.\nStress indicator: ${avgStress.toFixed(1)}/10.\n\n` : '\n')+
      `Chatbot sessions: ${chats.length} messages exchanged.\n\n`+
      `Recommendations:\n`+
      `• ${avgMood<5 || avgMood===0 ? 'Consider speaking with a mental health professional':'Continue your current self-care routine'}\n`+
      `• Practice daily mindfulness for 10 minutes\n`+
      `• Maintain a consistent sleep schedule (7–9 hours)\n`+
      `• Stay connected with friends and family`
    );
    setGen(false);
  };

  /* ── Empty state ─────────────────────────────────────────────── */
  if(!hasData) return(
    <div className="p-6 min-h-full flex flex-col items-center justify-center gap-5" style={{background:'var(--void)'}}>
      <div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
        <BarChart3 className="w-10 h-10 opacity-20" style={{color:'var(--text-2)'}}/>
      </div>
      <div className="text-center max-w-sm">
        <h2 className="font-display text-lg font-bold mb-2" style={{color:'var(--text-1)'}}>No Reports Yet</h2>
        <p className="text-sm leading-relaxed" style={{color:'var(--text-2)'}}>
          Your reports will appear here once you start logging moods, running emotion analyses, or chatting with the AI.
        </p>
      </div>
      <div className="flex gap-3">
        <button onClick={()=>navigate('/mood')} className="px-4 py-2 rounded-xl text-sm font-semibold transition-all" style={{background:'var(--emerald)15',border:'1px solid var(--emerald)40',color:'var(--emerald)'}}>Log First Mood</button>
        <button onClick={()=>navigate('/chatbot')} className="px-4 py-2 rounded-xl text-sm font-semibold transition-all" style={{background:'var(--pulse)15',border:'1px solid var(--pulse)40',color:'var(--pulse)'}}>Open Chatbot</button>
        <button onClick={()=>navigate('/assessment')} className="px-4 py-2 rounded-xl text-sm font-semibold transition-all" style={{background:'var(--accent)15',border:'1px solid var(--accent)40',color:'var(--accent)'}}>Take Assessment</button>
      </div>
    </div>
  );

  return(
    <div className="p-6 min-h-full space-y-5" style={{background:'var(--void)'}}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--accent)15',border:'1px solid var(--accent)40'}}>
            <BarChart3 className="w-5 h-5" style={{color:'var(--accent)'}}/>
          </div>
          <div>
            <h1 className="font-display text-lg font-bold" style={{color:'var(--text-1)'}}>Reports & Insights</h1>
            <p className="text-xs" style={{color:'var(--text-2)'}}>AI-generated from your real data</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(['week','month','quarter'] as const).map(p=>(
            <button key={p} onClick={()=>setPeriod(p)} className="px-3 py-1.5 rounded-lg text-xs capitalize font-medium transition-all"
              style={{background:period===p?'var(--accent)12':'transparent',border:`1px solid ${period===p?'var(--accent)40':'var(--border)'}`,color:period===p?'var(--accent)':'var(--text-2)'}}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          {l:'Avg Mood',    v:moods.length?`${avgMood.toFixed(1)}/10`:'—',    c:'var(--accent)'},
          {l:'Avg Stress',  v:analyses.length?`${avgStress.toFixed(1)}/10`:'—', c:'var(--emerald)'},
          {l:'Sessions',    v:analyses.length+chats.length,                    c:'var(--pulse)'},
          {l:'Mood Entries',v:moods.length,                                    c:'var(--amber)'},
        ].map(s=>(
          <div key={s.l} className="rounded-xl p-3" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
            <p className="text-xs" style={{color:'var(--text-3)'}}>{s.l}</p>
            <p className="text-xl font-display font-bold mt-0.5" style={{color:s.c}}>{String(s.v)}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Mood trend */}
        <div className="col-span-2 rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <h3 className="text-sm font-display font-semibold mb-3" style={{color:'var(--text-1)'}}>Mood Trend</h3>
          {moodTrend.length>=2?(
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={moodTrend}>
                <defs>
                  <linearGradient id="mG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--accent)" stopOpacity={0.25}/><stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                <XAxis dataKey="n" tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false}/>
                <YAxis domain={[0,10]} tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false}/>
                <Tooltip content={<TT/>}/>
                <Area type="monotone" dataKey="mood" stroke="var(--accent)" fill="url(#mG)" strokeWidth={2} name="Mood" dot={{fill:'var(--accent)',r:3}}/>
              </AreaChart>
            </ResponsiveContainer>
          ):(
            <div className="h-48 flex items-center justify-center" style={{color:'var(--text-3)'}}>
              <p className="text-xs">Log at least 2 moods to see your trend</p>
            </div>
          )}
        </div>

        {/* Emotion pie */}
        <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <h3 className="text-sm font-display font-semibold mb-3" style={{color:'var(--text-1)'}}>Emotion Distribution</h3>
          {emotionPie.length>0?(
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={emotionPie} dataKey="value" cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3}>
                    {emotionPie.map((e,i)=><Cell key={i} fill={e.color}/>)}
                  </Pie>
                  <Tooltip formatter={(v:any,n:any)=>[`${v} session${v!==1?'s':''}`,n]}/>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1 mt-1">
                {emotionPie.slice(0,5).map(e=>(
                  <div key={e.name} className="flex items-center gap-2 text-xs">
                    <div className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{background:e.color}}/>
                    <span className="flex-1 capitalize" style={{color:'var(--text-2)'}}>{e.name}</span>
                    <span className="font-mono" style={{color:'var(--text-3)'}}>{e.value}</span>
                  </div>
                ))}
              </div>
            </>
          ):(
            <div className="h-48 flex items-center justify-center" style={{color:'var(--text-3)'}}>
              <p className="text-xs text-center">Run emotion analyses to see distribution</p>
            </div>
          )}
        </div>
      </div>

      {/* Session bar */}
      <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
        <h3 className="text-sm font-display font-semibold mb-3" style={{color:'var(--text-1)'}}>Sessions by Module</h3>
        {sessionBar.every(b=>b.sessions===0)?(
          <div className="h-28 flex items-center justify-center" style={{color:'var(--text-3)'}}>
            <p className="text-xs">No sessions recorded yet</p>
          </div>
        ):(
          <ResponsiveContainer width="100%" height={130}>
            <BarChart data={sessionBar}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
              <XAxis dataKey="name" tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false} allowDecimals={false}/>
              <Tooltip content={<TT/>}/>
              <Bar dataKey="sessions" fill="var(--pulse)" radius={[4,4,0,0]} opacity={0.85} name="Sessions"/>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* AI narrative */}
      <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4" style={{color:'var(--pulse)'}}/>
            <h3 className="text-sm font-display font-semibold" style={{color:'var(--text-1)'}}>AI Narrative Report</h3>
          </div>
          <button onClick={generate} disabled={generating}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all"
            style={{background:'var(--pulse)12',border:'1px solid var(--pulse)35',color:'var(--pulse)',opacity:generating?0.6:1}}>
            {generating?<><RefreshCw className="w-3.5 h-3.5 animate-spin"/>Generating…</>:<><TrendingUp className="w-3.5 h-3.5"/>Generate Report</>}
          </button>
        </div>
        {aiReport?(
          <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}>
            <pre className="text-xs leading-relaxed whitespace-pre-wrap" style={{color:'var(--text-2)',fontFamily:'DM Sans,sans-serif'}}>{aiReport}</pre>
            <button className="mt-3 flex items-center gap-1.5 text-xs transition-all" style={{color:'var(--text-3)'}}>
              <Download className="w-3.5 h-3.5"/>Export PDF
            </button>
          </motion.div>
        ):(
          <p className="text-sm text-center py-4" style={{color:'var(--text-3)'}}>
            Click Generate to create an AI analysis of your {hasData?'collected':'recorded'} data
          </p>
        )}
      </div>
    </div>
  );
}
