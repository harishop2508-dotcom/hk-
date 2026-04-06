import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Smartphone, Moon, Instagram, Clock, Tv, Activity,
  Save, CheckCircle2, Brain, TrendingUp, AlertTriangle, BarChart3
} from 'lucide-react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer
} from 'recharts';
import { useUserDB } from '../store/mockDB';
import toast from 'react-hot-toast';

/* ── Types ─────────────────────────────────────────────────────── */
interface DailyLog {
  id: string;
  date: string;
  screenTime: number;       // hours/day
  socialMedia: number;      // hours/day
  sleepHours: number;       // hours/night
  sleepQuality: number;     // 1–10
  exerciseMin: number;      // minutes/day
  waterGlasses: number;     // glasses
  outdoorMin: number;       // minutes outside
  workHours: number;        // hours
  meditationMin: number;    // minutes
  apps: { instagram: number; youtube: number; whatsapp: number; netflix: number; other: number };
  stress: number;           // 1–10
  mood: number;             // 1–10
  notes: string;
}

const EMPTY_FORM = (): Partial<DailyLog> => ({
  screenTime:6, socialMedia:2.5, sleepHours:7, sleepQuality:7,
  exerciseMin:30, waterGlasses:6, outdoorMin:30, workHours:8,
  meditationMin:0, stress:4, mood:6, notes:'',
  apps:{ instagram:45, youtube:60, whatsapp:30, netflix:45, other:30 },
});

/* ── Wellness scoring ─────────────────────────────────────────── */
function score(log: Partial<DailyLog>) {
  let s = 100;
  if ((log.screenTime||0) > 8)   s -= ((log.screenTime||0)-8)*5;
  if ((log.socialMedia||0) > 3)  s -= ((log.socialMedia||0)-3)*8;
  if ((log.sleepHours||0) < 7)   s -= (7-(log.sleepHours||0))*8;
  if ((log.sleepHours||0) > 9)   s -= ((log.sleepHours||0)-9)*4;
  if ((log.exerciseMin||0) < 20) s -= (20-(log.exerciseMin||0))*0.5;
  s += (log.sleepQuality||0)*1.5;
  s += Math.min((log.meditationMin||0)/30,1)*10;
  s += Math.min((log.waterGlasses||0)/8,1)*8;
  s -= (log.stress||5)*2;
  s += (log.mood||5)*2;
  return Math.max(10, Math.min(100, Math.round(s)));
}

function classify(s: number) {
  if (s>=80) return { label:'Excellent', color:'var(--emerald)', risk:'low' };
  if (s>=60) return { label:'Good',      color:'var(--accent)',  risk:'low' };
  if (s>=40) return { label:'Fair',      color:'var(--amber)',   risk:'moderate' };
  return             { label:'Poor',     color:'var(--coral)',   risk:'high' };
}

const TT = ({active,payload,label}:any) => {
  if(!active||!payload?.length) return null;
  return <div className="rounded-lg p-2.5 text-xs" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
    <p className="mb-1" style={{color:'var(--text-3)'}}>{label}</p>
    {payload.map((p:any)=><p key={p.name} style={{color:p.stroke||p.fill||'var(--accent)'}}>{p.name}: {p.value}</p>)}
  </div>;
};

/* ── Slider row ───────────────────────────────────────────────── */
function SliderRow({icon:Icon,label,sub,value,min,max,unit,color,onChange}:any){
  return(
    <div className="rounded-xl p-3" style={{background:'var(--void)',border:'1px solid var(--border)'}}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 flex-shrink-0" style={{color}}/>
        <div className="flex-1">
          <p className="text-xs font-semibold" style={{color:'var(--text-1)'}}>{label}</p>
          {sub && <p className="text-[10px]" style={{color:'var(--text-3)'}}>{sub}</p>}
        </div>
        <span className="text-sm font-display font-bold" style={{color}}>{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} value={value} onChange={e=>onChange(+e.target.value)}
        className="w-full cursor-pointer" style={{accentColor:color,height:'4px'}}/>
      <div className="flex justify-between text-[9px] mt-0.5" style={{color:'var(--text-3)'}}>
        <span>{min}{unit}</span><span>{max}{unit}</span>
      </div>
    </div>
  );
}

/* ── Main ─────────────────────────────────────────────────────── */
export default function BehavioralAnalysis() {
  const { db, setDB } = useUserDB();
  const [form, setForm]     = useState(EMPTY_FORM());
  const [tab,  setTab]      = useState<'log'|'history'|'insights'>('log');
  const [saved,setSaved]    = useState(false);

  const F = (k: keyof DailyLog, v: any) => setForm(prev => ({ ...prev, [k]: v }));
  const FA = (k: string, v: number)     => setForm(prev => ({ ...prev, apps: { ...(prev.apps as any), [k]: v } }));

  const wellnessScore = score(form);
  const cls           = classify(wellnessScore);

  const saveLog = () => {
    const today = new Date().toISOString().split('T')[0];
    const rec = { ...form, id: Date.now()+'', date: today } as DailyLog;
    setDB(prev => ({
      ...prev,
      // store behavioral logs in moods for now (reuse schema)
      moods: [{ id:rec.id, userId:'me', score:wellnessScore/10, emotion:'neutral', note:`Screen:${form.screenTime}h Sleep:${form.sleepHours}h Exercise:${form.exerciseMin}min`, date:today }, ...prev.moods],
      sessionCount: prev.sessionCount + 1,
      points: prev.points + 20,
    }));
    setSaved(true);
    toast.success(`Daily behaviour logged! Wellness: ${wellnessScore}/100`);
    setTimeout(() => setSaved(false), 3000);
  };

  // Build history from moods that have behavioral notes
  const history = db.moods.filter(m => m.note.includes('Screen:')).slice(0, 14);

  const radarData = [
    { s:'Sleep',    A: Math.round((form.sleepQuality||5)/10*100) },
    { s:'Exercise', A: Math.round(Math.min((form.exerciseMin||0)/60,1)*100) },
    { s:'Hydration',A: Math.round(Math.min((form.waterGlasses||0)/8,1)*100) },
    { s:'Digital',  A: Math.round(Math.max(0,1-(form.screenTime||6)/12)*100) },
    { s:'Mindful',  A: Math.round(Math.min((form.meditationMin||0)/20,1)*100) },
    { s:'Social',   A: Math.round(Math.max(0,1-(form.socialMedia||2)/6)*100) },
  ];

  const totalAppMin = Object.values(form.apps || {}).reduce((a,b)=>a+b,0);

  return (
    <div className="p-5 min-h-full space-y-4" style={{background:'var(--void)'}}>
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--pulse)18',border:'1px solid var(--pulse)40'}}>
          <Smartphone className="w-5 h-5" style={{color:'var(--pulse)'}}/>
        </div>
        <div>
          <h1 className="font-display text-lg font-bold" style={{color:'var(--text-1)'}}>Behavioural Analysis</h1>
          <p className="text-xs" style={{color:'var(--text-2)'}}>Screen time · Social media · Sleep · Exercise · Daily habits</p>
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs font-mono px-2.5 py-1 rounded-lg" style={{background:'var(--panel)',border:'1px solid var(--border)',color:'var(--text-2)'}}>
          Wellness Score: <span className="font-bold ml-1" style={{color:cls.color}}>{wellnessScore}/100</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5">
        {([['log','📝 Daily Log'],['history','📊 History'],['insights','💡 Insights']] as const).map(([id,label])=>(
          <button key={id} onClick={()=>setTab(id as any)}
            className="px-4 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{background:tab===id?'var(--pulse)15':'var(--panel)',border:`1px solid ${tab===id?'var(--pulse)40':'var(--border)'}`,color:tab===id?'var(--pulse)':'var(--text-2)'}}>
            {label}
          </button>
        ))}
      </div>

      {/* ══ TAB: LOG ══ */}
      {tab==='log' && (
        <div className="grid grid-cols-3 gap-4">
          {/* LEFT: Wellness score */}
          <div className="space-y-3">
            {/* Score ring */}
            <div className="rounded-xl p-4 text-center" style={{background:'var(--panel)',border:`2px solid ${cls.color}40`}}>
              <p className="text-xs mb-2" style={{color:'var(--text-3)'}}>Today's Wellness Score</p>
              <div className="relative w-28 h-28 mx-auto">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="40" fill="none" strokeWidth="8" style={{stroke:'var(--border)'}}/>
                  <motion.circle cx="50" cy="50" r="40" fill="none" strokeWidth="8"
                    stroke={cls.color} strokeLinecap="round"
                    strokeDasharray={`${2*Math.PI*40}`}
                    animate={{strokeDashoffset:`${2*Math.PI*40*(1-wellnessScore/100)}`}}
                    transition={{duration:0.6}}/>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p className="text-3xl font-display font-black" style={{color:cls.color}}>{wellnessScore}</p>
                  <p className="text-[10px]" style={{color:'var(--text-3)'}}>/ 100</p>
                </div>
              </div>
              <p className="text-sm font-semibold mt-2" style={{color:cls.color}}>{cls.label}</p>
              <p className="text-[10px] mt-1 capitalize" style={{color:'var(--text-3)'}}>Risk: {cls.risk}</p>
            </div>

            {/* Radar */}
            <div className="rounded-xl p-3" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <p className="text-xs font-semibold mb-2" style={{color:'var(--text-2)'}}>Behaviour Profile</p>
              <ResponsiveContainer width="100%" height={170}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="var(--border)"/>
                  <PolarAngleAxis dataKey="s" tick={{fill:'var(--text-2)',fontSize:10}}/>
                  <Radar dataKey="A" stroke="var(--pulse)" fill="var(--pulse)" fillOpacity={0.2} strokeWidth={2}/>
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Save */}
            <button onClick={saveLog}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all"
              style={{background:saved?'var(--emerald)20':'var(--pulse)18',border:`1px solid ${saved?'var(--emerald)':'var(--pulse)'}40`,color:saved?'var(--emerald)':'var(--pulse)'}}>
              {saved ? <><CheckCircle2 className="w-4 h-4"/>Saved!</> : <><Save className="w-4 h-4"/>Save Today's Log</>}
            </button>
          </div>

          {/* MIDDLE: Digital & Sleep */}
          <div className="space-y-3">
            <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <p className="text-xs font-semibold mb-3 flex items-center gap-1.5" style={{color:'var(--text-1)'}}>
                <Smartphone className="w-3.5 h-3.5" style={{color:'var(--accent)'}}/>📱 Screen Time
              </p>
              <div className="space-y-2.5">
                <SliderRow icon={Smartphone} label="Total Screen Time" sub="All devices" value={form.screenTime||6} min={0} max={16} unit="h" color="var(--accent)" onChange={(v:number)=>F('screenTime',v)}/>
                <SliderRow icon={Instagram} label="Social Media" sub="Instagram, Twitter, TikTok" value={form.socialMedia||2} min={0} max={8} unit="h" color="#ec4899" onChange={(v:number)=>F('socialMedia',v)}/>
                <SliderRow icon={Tv} label="Streaming / Video" sub="YouTube, Netflix, etc." value={form.apps?.youtube||60} min={0} max={300} unit="min" color="#ef4444" onChange={(v:number)=>FA('youtube',v)}/>
              </div>
            </div>

            <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <p className="text-xs font-semibold mb-3 flex items-center gap-1.5" style={{color:'var(--text-1)'}}>
                <Moon className="w-3.5 h-3.5" style={{color:'var(--pulse)'}}/>🌙 Sleep
              </p>
              <div className="space-y-2.5">
                <SliderRow icon={Moon} label="Sleep Duration" sub="Total hours last night" value={form.sleepHours||7} min={3} max={12} unit="h" color="var(--pulse)" onChange={(v:number)=>F('sleepHours',v)}/>
                <SliderRow icon={Activity} label="Sleep Quality" sub="How rested did you feel?" value={form.sleepQuality||7} min={1} max={10} unit="/10" color="#a78bfa" onChange={(v:number)=>F('sleepQuality',v)}/>
              </div>
            </div>

            {/* App breakdown */}
            <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <p className="text-xs font-semibold mb-2" style={{color:'var(--text-2)'}}>App Usage Breakdown</p>
              <div className="space-y-1.5">
                {[
                  {name:'Instagram', key:'instagram', color:'#ec4899'},
                  {name:'WhatsApp',  key:'whatsapp',  color:'#22c55e'},
                  {name:'YouTube',   key:'youtube',   color:'#ef4444'},
                  {name:'Netflix',   key:'netflix',   color:'#dc2626'},
                  {name:'Other',     key:'other',     color:'var(--text-3)'},
                ].map(app=>(
                  <div key={app.key} className="flex items-center gap-2">
                    <span className="text-[10px] w-16 flex-shrink-0" style={{color:'var(--text-2)'}}>{app.name}</span>
                    <div className="flex-1 rounded-full h-2 overflow-hidden" style={{background:'var(--void)'}}>
                      <motion.div animate={{width:`${Math.min(((form.apps as any)?.[app.key]||0)/180*100,100)}%`}} transition={{duration:0.4}}
                        className="h-full rounded-full" style={{background:app.color}}/>
                    </div>
                    <input type="number" min={0} max={300} value={(form.apps as any)?.[app.key]||0}
                      onChange={e=>FA(app.key,+e.target.value)}
                      className="w-12 text-xs font-mono text-right rounded px-1 py-0.5 outline-none"
                      style={{background:'var(--void)',border:'1px solid var(--border)',color:'#111'}}/>
                    <span className="text-[10px]" style={{color:'var(--text-3)'}}>min</span>
                  </div>
                ))}
              </div>
              <p className="text-[10px] mt-2 text-right font-mono" style={{color:'var(--text-3)'}}>Total: {totalAppMin}min / {(totalAppMin/60).toFixed(1)}h</p>
            </div>
          </div>

          {/* RIGHT: Health & Wellbeing */}
          <div className="space-y-3">
            <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <p className="text-xs font-semibold mb-3 flex items-center gap-1.5" style={{color:'var(--text-1)'}}>
                <Activity className="w-3.5 h-3.5" style={{color:'var(--emerald)'}}/>🏃 Physical Activity
              </p>
              <div className="space-y-2.5">
                <SliderRow icon={Activity} label="Exercise" sub="Running, gym, sports, yoga" value={form.exerciseMin||30} min={0} max={180} unit="min" color="var(--emerald)" onChange={(v:number)=>F('exerciseMin',v)}/>
                <SliderRow icon={Clock} label="Outdoors" sub="Time outside / fresh air" value={form.outdoorMin||30} min={0} max={240} unit="min" color="#34d399" onChange={(v:number)=>F('outdoorMin',v)}/>
              </div>
            </div>

            <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <p className="text-xs font-semibold mb-3 flex items-center gap-1.5" style={{color:'var(--text-1)'}}>
                <Brain className="w-3.5 h-3.5" style={{color:'var(--amber)'}}/>🧠 Mental Wellbeing
              </p>
              <div className="space-y-2.5">
                <SliderRow icon={Brain}    label="Meditation / Mindfulness" sub="" value={form.meditationMin||0}    min={0} max={60}  unit="min" color="var(--amber)"  onChange={(v:number)=>F('meditationMin',v)}/>
                <SliderRow icon={Activity} label="Stress Level"              sub="Higher = more stressed" value={form.stress||4} min={1} max={10} unit="/10" color="var(--coral)"  onChange={(v:number)=>F('stress',v)}/>
                <SliderRow icon={Activity} label="Mood Score"                sub=""                       value={form.mood||6}   min={1} max={10} unit="/10" color="var(--accent)" onChange={(v:number)=>F('mood',v)}/>
              </div>
            </div>

            <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <p className="text-xs font-semibold mb-3 flex items-center gap-1.5" style={{color:'var(--text-1)'}}>
                💧 Hydration & Work
              </p>
              <div className="space-y-2.5">
                <SliderRow icon={Activity} label="Water Glasses" sub="" value={form.waterGlasses||6} min={0} max={12} unit=" glasses" color="#38bdf8" onChange={(v:number)=>F('waterGlasses',v)}/>
                <SliderRow icon={Clock}    label="Work Hours"    sub="" value={form.workHours||8}    min={0} max={16} unit="h"        color="var(--text-2)" onChange={(v:number)=>F('workHours',v)}/>
              </div>
            </div>

            {/* Notes */}
            <div className="rounded-xl p-3" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <p className="text-xs font-semibold mb-1.5" style={{color:'var(--text-2)'}}>Notes</p>
              <textarea value={form.notes||''} onChange={e=>F('notes',e.target.value)}
                placeholder="How was your day? Any observations…" rows={2}
                className="w-full rounded-lg p-2 text-xs resize-none outline-none"
                style={{background:'#fff',color:'#111',border:'1px solid var(--border)'}}/>
            </div>
          </div>
        </div>
      )}

      {/* ══ TAB: HISTORY ══ */}
      {tab==='history' && (
        <div className="space-y-4">
          {history.length === 0 ? (
            <div className="rounded-xl py-16 flex flex-col items-center gap-3" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <BarChart3 className="w-10 h-10 opacity-20" style={{color:'var(--text-2)'}}/>
              <p className="text-sm" style={{color:'var(--text-3)'}}>No logs yet — save today's log to see history</p>
            </div>
          ) : (
            <>
              <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
                <h3 className="text-sm font-display font-semibold mb-3" style={{color:'var(--text-1)'}}>Wellness Score Over Time</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={history.map((m,i)=>({d:m.date.slice(5),score:Math.round(m.score*10)}))}>
                    <defs><linearGradient id="wG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--pulse)" stopOpacity={0.25}/><stop offset="95%" stopColor="var(--pulse)" stopOpacity={0}/></linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                    <XAxis dataKey="d" tick={{fill:'var(--text-3)',fontSize:10}} axisLine={false} tickLine={false}/>
                    <YAxis domain={[0,100]} tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false}/>
                    <Tooltip content={<TT/>}/>
                    <Area type="monotone" dataKey="score" stroke="var(--pulse)" fill="url(#wG)" strokeWidth={2} name="Wellness"/>
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="rounded-xl overflow-hidden" style={{border:'1px solid var(--border)'}}>
                <div className="grid grid-cols-4 gap-3 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider" style={{borderBottom:'1px solid var(--border)',background:'var(--panel)',color:'var(--text-3)'}}>
                  <div>Date</div><div>Wellness</div><div>Details</div><div>Status</div>
                </div>
                {history.map((m,i)=>(
                  <div key={i} className="grid grid-cols-4 gap-3 px-4 py-3 items-center text-xs"
                    style={{borderBottom:'1px solid var(--border)30',background:i%2===0?'var(--void)':'var(--panel)'}}>
                    <div className="font-mono" style={{color:'var(--text-2)'}}>{m.date}</div>
                    <div className="font-bold" style={{color:classify(Math.round(m.score*10)).color}}>{Math.round(m.score*10)}/100</div>
                    <div style={{color:'var(--text-3)'}}>{m.note.replace('Screen:','📱').replace('Sleep:','🌙').replace('Exercise:','🏃')}</div>
                    <div><span className="px-2 py-0.5 rounded text-[10px] font-semibold" style={{background:classify(Math.round(m.score*10)).color+'20',color:classify(Math.round(m.score*10)).color}}>{classify(Math.round(m.score*10)).label}</span></div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* ══ TAB: INSIGHTS ══ */}
      {tab==='insights' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-3">
            {[
              { score: wellnessScore>=70, icon:'📱', title:'Screen Time', ok: (form.screenTime||0)<=6, msg: (form.screenTime||0)<=6 ? `Good — ${form.screenTime}h is within healthy range (≤6h/day).` : `⚠️ ${form.screenTime}h exceeds recommended 6h/day. Try app timers.` },
              { score:true, icon:'🌙', title:'Sleep Quality', ok: (form.sleepHours||0)>=7&&(form.sleepQuality||0)>=6, msg: (form.sleepHours||0)>=7 ? `${form.sleepHours}h sleep with quality ${form.sleepQuality}/10 is ${(form.sleepQuality||0)>=7?'excellent':'fair'}.` : `⚠️ Under 7h sleep significantly impacts mood and cognition.` },
              { score:true, icon:'🏃', title:'Physical Activity', ok: (form.exerciseMin||0)>=20, msg: (form.exerciseMin||0)>=20 ? `${form.exerciseMin}min exercise boosts serotonin and reduces stress hormones.` : `No exercise logged. Even 20min walk improves mood measurably.` },
              { score:true, icon:'📲', title:'Social Media', ok: (form.socialMedia||0)<=2, msg: (form.socialMedia||0)<=2 ? `${form.socialMedia}h social media is within healthy range.` : `⚠️ ${form.socialMedia}h exceeds 2h/day linked to anxiety and FOMO.` },
              { score:true, icon:'🧘', title:'Mindfulness', ok: (form.meditationMin||0)>=10, msg: (form.meditationMin||0)>=10 ? `${form.meditationMin}min meditation supports emotional regulation.` : `No mindfulness today. 10 min/day reduces cortisol by ~14%.` },
              { score:true, icon:'💧', title:'Hydration', ok: (form.waterGlasses||0)>=8, msg: (form.waterGlasses||0)>=8 ? `${form.waterGlasses} glasses — well hydrated! Hydration directly impacts energy and mood.` : `Only ${form.waterGlasses} glasses. Target 8 glasses/day for cognitive function.` },
            ].map((ins,i)=>(
              <div key={i} className="rounded-xl p-3 flex items-start gap-2.5" style={{background:'var(--panel)',border:`1px solid ${ins.ok?'var(--emerald)':'var(--amber)'}30`}}>
                <span className="text-lg flex-shrink-0">{ins.icon}</span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-semibold" style={{color:'var(--text-1)'}}>{ins.title}</p>
                    <span style={{color:ins.ok?'var(--emerald)':'var(--amber)'}}>{ins.ok?'✓':'!'}</span>
                  </div>
                  <p className="text-xs mt-0.5 leading-relaxed" style={{color:'var(--text-3)'}}>{ins.msg}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            {/* Recommended actions */}
            <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-4 h-4" style={{color:'var(--accent)'}}/>
                <p className="text-sm font-display font-semibold" style={{color:'var(--text-1)'}}>Today's Action Plan</p>
              </div>
              <div className="space-y-2">
                {[
                  (form.socialMedia||0)>2 && '📵 Set a 2h social media limit in your phone settings',
                  (form.sleepHours||0)<7  && '🛌 Aim for 7–8h tonight — set a consistent bedtime',
                  (form.exerciseMin||0)<20&& '🚶 Take a 20-min walk — this is the #1 mood booster',
                  (form.waterGlasses||0)<6&& '💧 Drink 2 more glasses of water before dinner',
                  (form.screenTime||0)>8  && '📵 Use grayscale mode on phone to reduce screen appeal',
                  (form.meditationMin||0)<5&& '🧘 Try the Headspace or Calm app for 5 min tonight',
                  (form.stress||5)>6       && '🫁 Physiological sigh: double-inhale + long exhale — repeat 3×',
                ].filter(Boolean).slice(0,5).map((action,i)=>(
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" style={{color:'var(--emerald)'}}/>
                    <p className="text-xs leading-relaxed" style={{color:'var(--text-2)'}}>{action as string}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Health correlations */}
            <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <p className="text-xs font-semibold mb-3" style={{color:'var(--text-2)'}}>📊 Behaviour → Mood Correlation</p>
              <div className="space-y-2">
                {[
                  {label:'Sleep quality → Mood',      val:Math.min(100,Math.round((form.sleepQuality||5)*8+(form.sleepHours||7>6?15:0))), c:'var(--purple-400, #a78bfa)'},
                  {label:'Exercise → Energy',          val:Math.min(100,Math.round((form.exerciseMin||0)/120*100+30)), c:'var(--emerald)'},
                  {label:'Social media → Anxiety',     val:Math.min(100,Math.round((form.socialMedia||2)/6*100)),      c:'#ec4899'},
                  {label:'Mindfulness → Calm',         val:Math.min(100,Math.round((form.meditationMin||0)/30*100+10)),c:'var(--accent)'},
                ].map(c=>(
                  <div key={c.label} className="flex items-center gap-2">
                    <span className="text-[10px] w-32 flex-shrink-0" style={{color:'var(--text-2)'}}>{c.label}</span>
                    <div className="flex-1 rounded-full h-2 overflow-hidden" style={{background:'var(--void)'}}>
                      <motion.div animate={{width:`${c.val}%`}} transition={{duration:0.5}}
                        className="h-full rounded-full" style={{background:c.c}}/>
                    </div>
                    <span className="text-[10px] font-mono w-8 text-right" style={{color:'var(--text-3)'}}>{c.val}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
