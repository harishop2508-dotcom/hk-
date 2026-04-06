import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Plus, CheckCircle2, Heart } from 'lucide-react';
import { useUserDB } from '../store/mockDB';
import toast from 'react-hot-toast';

const EMOTIONS = [
  { id:'great',   label:'Great',    emoji:'😄', color:'var(--emerald)', score:9 },
  { id:'good',    label:'Good',     emoji:'😊', color:'var(--accent)',  score:7 },
  { id:'okay',    label:'Okay',     emoji:'😐', color:'var(--amber)',   score:5 },
  { id:'bad',     label:'Low',      emoji:'😔', color:'#60a5fa',       score:3 },
  { id:'awful',   label:'Awful',    emoji:'😢', color:'var(--coral)',   score:1 },
];

const scoreColor = (s: number) =>
  s >= 8 ? 'var(--emerald)' : s >= 6 ? 'var(--accent)' : s >= 4 ? 'var(--amber)' : s >= 2 ? '#60a5fa' : 'var(--coral)';

const DAYS_OF_WEEK = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export default function MoodCalendar() {
  const { db, setDB }    = useUserDB();
  const [date, setDate]  = useState(new Date());
  const [selected, setSelected] = useState<string | null>(null);
  const [logging, setLogging]   = useState(false);
  const [logForm, setLogForm]   = useState({ emotion: 'good', note: '', score: 7 });

  const year  = date.getFullYear();
  const month = date.getMonth();

  const days = useMemo(() => {
    const first    = new Date(year, month, 1);
    const lastDate = new Date(year, month+1, 0).getDate();
    const startDay = first.getDay();
    return Array.from({ length: startDay + lastDate }, (_, i) => {
      if (i < startDay) return null;
      const d   = i - startDay + 1;
      const key = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      return { day: d, key };
    });
  }, [year, month]);

  const moodMap = useMemo(() => {
    const m: Record<string, any> = {};
    db.moods.forEach(mood => { m[mood.date] = mood; });
    return m;
  }, [db.moods]);

  const saveLog = () => {
    const today = selected || new Date().toISOString().split('T')[0];
    setDB(prev => ({
      ...prev,
      moods: [
        { id: Date.now()+'', userId:'me', score: logForm.score, emotion: logForm.emotion, note: logForm.note, date: today },
        ...prev.moods.filter(m => m.date !== today),
      ],
      points: prev.points + 5,
    }));
    toast.success('Mood logged! 🎉');
    setLogging(false);
    setLogForm({ emotion:'good', note:'', score:7 });
  };

  const avgMood = db.moods.length ? (db.moods.reduce((a,m) => a + m.score, 0) / db.moods.length) : 0;
  const streak  = (() => {
    let s = 0;
    const today = new Date();
    while (true) {
      const d = new Date(today); d.setDate(d.getDate() - s);
      const k = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      if (!moodMap[k]) break;
      s++;
    }
    return s;
  })();

  return (
    <div className="p-6 min-h-full space-y-5" style={{ background:'var(--void)' }}>
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background:'var(--amber)15', border:'1px solid var(--amber)40' }}>
          <Heart className="w-5 h-5" style={{ color:'var(--amber)' }}/>
        </div>
        <div>
          <h1 className="font-display text-lg font-bold" style={{ color:'var(--text-1)' }}>Mood Calendar</h1>
          <p className="text-xs" style={{ color:'var(--text-2)' }}>Track your daily emotional wellbeing</p>
        </div>
        <button onClick={() => setLogging(true)} className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold" style={{ background:'var(--amber)15', border:'1px solid var(--amber)40', color:'var(--amber)' }}>
          <Plus className="w-4 h-4"/>Log Today
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label:'Avg Mood',    value: db.moods.length ? `${avgMood.toFixed(1)}/10` : '—', color:'var(--accent)' },
          { label:'Day Streak',  value: streak > 0 ? `${streak} days` : '—',               color:'var(--coral)' },
          { label:'Total Logged',value: db.moods.length,                                     color:'var(--emerald)' },
        ].map(s => (
          <div key={s.label} className="rounded-xl p-3" style={{ background:'var(--panel)', border:'1px solid var(--border)' }}>
            <p className="text-xs" style={{ color:'var(--text-3)' }}>{s.label}</p>
            <p className="text-xl font-display font-bold mt-0.5" style={{ color:s.color }}>{String(s.value)}</p>
          </div>
        ))}
      </div>

      {/* Calendar */}
      <div className="rounded-xl p-5" style={{ background:'var(--panel)', border:'1px solid var(--border)' }}>
        {/* Nav */}
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => setDate(d => new Date(d.getFullYear(), d.getMonth()-1))}
            className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ border:'1px solid var(--border)', color:'var(--text-2)' }}>
            <ChevronLeft className="w-4 h-4"/>
          </button>
          <h2 className="font-display font-semibold" style={{ color:'var(--text-1)' }}>
            {date.toLocaleString('default',{month:'long'})} {year}
          </h2>
          <button onClick={() => setDate(d => new Date(d.getFullYear(), d.getMonth()+1))}
            className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ border:'1px solid var(--border)', color:'var(--text-2)' }}>
            <ChevronRight className="w-4 h-4"/>
          </button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {DAYS_OF_WEEK.map(d => (
            <div key={d} className="text-center text-[10px] font-semibold uppercase py-1" style={{ color:'var(--text-3)' }}>{d}</div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-1">
          {days.map((d, i) => {
            if (!d) return <div key={i}/>;
            const mood  = moodMap[d.key];
            const today = new Date().toISOString().split('T')[0];
            const isToday = d.key === today;
            const col   = mood ? scoreColor(mood.score) : undefined;
            return (
              <button key={d.key}
                onClick={() => { setSelected(d.key); if (mood) {} else setLogging(true); }}
                className="aspect-square rounded-xl flex flex-col items-center justify-center text-xs transition-all"
                style={{
                  background: mood ? `${col}20` : isToday ? 'var(--accent)10' : 'var(--void)',
                  border:     isToday ? '2px solid var(--accent)50' : mood ? `1px solid ${col}40` : '1px solid var(--border)30',
                  color:      mood ? col : isToday ? 'var(--accent)' : 'var(--text-2)',
                }}>
                <span className="font-mono font-semibold text-[11px]">{d.day}</span>
                {mood && <span className="text-[14px] leading-none mt-0.5">{EMOTIONS.find(e=>e.id===mood.emotion)?.emoji||'😐'}</span>}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-4 justify-center">
          {EMOTIONS.map(e => (
            <div key={e.id} className="flex items-center gap-1.5">
              <span className="text-sm">{e.emoji}</span>
              <span className="text-[10px]" style={{ color:'var(--text-3)' }}>{e.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Log mood modal */}
      <AnimatePresence>
        {logging && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 flex items-center justify-center z-50 p-4"
            style={{ background:'rgba(4,8,16,0.85)', backdropFilter:'blur(8px)' }}
            onClick={e => { if(e.target===e.currentTarget) setLogging(false); }}>
            <motion.div initial={{ scale:0.9, y:24 }} animate={{ scale:1, y:0 }} exit={{ scale:0.9, y:24 }}
              className="w-full max-w-sm rounded-2xl p-6 space-y-5"
              style={{ background:'var(--panel)', border:'1px solid var(--border)' }}>
              <h3 className="font-display text-base font-bold" style={{ color:'var(--text-1)' }}>
                {selected ? `Log mood for ${selected}` : "How are you feeling today?"}
              </h3>

              {/* Emotion buttons */}
              <div className="grid grid-cols-5 gap-2">
                {EMOTIONS.map(e => (
                  <button key={e.id} onClick={() => setLogForm(f => ({...f, emotion:e.id, score:e.score}))}
                    className="flex flex-col items-center gap-1 p-2 rounded-xl transition-all"
                    style={{
                      background: logForm.emotion===e.id ? `${e.color}20` : 'var(--void)',
                      border:     logForm.emotion===e.id ? `2px solid ${e.color}` : '2px solid transparent',
                    }}>
                    <span className="text-2xl">{e.emoji}</span>
                    <span className="text-[9px] font-semibold" style={{ color: logForm.emotion===e.id ? e.color : 'var(--text-3)' }}>{e.label}</span>
                  </button>
                ))}
              </div>

              {/* Note */}
              <div>
                <label className="text-xs font-medium block mb-1.5" style={{ color:'var(--text-2)' }}>Notes (optional)</label>
                <textarea value={logForm.note} onChange={e => setLogForm(f => ({...f,note:e.target.value}))}
                  placeholder="What's on your mind?" rows={3}
                  className="w-full rounded-xl p-3 text-sm resize-none outline-none"
                  style={{ background:'#ffffff', color:'#111111', border:'2px solid #e2e8f0' }}/>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setLogging(false)} className="flex-1 py-2.5 rounded-xl text-sm" style={{ border:'1px solid var(--border)', color:'var(--text-2)' }}>Cancel</button>
                <button onClick={saveLog} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold" style={{ background:'var(--emerald)', color:'#000' }}>
                  <CheckCircle2 className="w-4 h-4"/>Save Mood
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
