import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Brain, CheckCircle2, RotateCcw, AlertTriangle } from 'lucide-react';
import { useUserDB } from '../store/mockDB';
import { analyzeText } from '../lib/aiEngine';
import toast from 'react-hot-toast';

const QUESTIONS = [
  { id:1,  text:"I feel emotionally drained from my work.",                     category:"exhaustion" },
  { id:2,  text:"I feel used up at the end of the working day.",                category:"exhaustion" },
  { id:3,  text:"I feel fatigued when I get up in the morning.",                category:"exhaustion" },
  { id:4,  text:"I can easily understand how people feel about things.",         category:"efficacy",     reverse:true },
  { id:5,  text:"I feel I treat some people as if they were impersonal objects.",category:"depersonalization" },
  { id:6,  text:"Working with people all day is really a strain for me.",        category:"exhaustion" },
  { id:7,  text:"I deal very effectively with the problems of the people I work with.", category:"efficacy", reverse:true },
  { id:8,  text:"I feel burned out from my work.",                               category:"exhaustion" },
  { id:9,  text:"I feel I'm positively influencing others' lives through my work.", category:"efficacy", reverse:true },
  { id:10, text:"I've become more callous toward people since I took this job.", category:"depersonalization" },
  { id:11, text:"I worry that this job is hardening me emotionally.",            category:"depersonalization" },
  { id:12, text:"I feel very energetic.",                                        category:"efficacy",     reverse:true },
  { id:13, text:"I feel frustrated by my job.",                                  category:"exhaustion" },
  { id:14, text:"I feel I'm working too hard on my job.",                        category:"exhaustion" },
  { id:15, text:"I don't really care what happens to some people I work with.", category:"depersonalization" },
  { id:16, text:"Working with people directly puts too much stress on me.",      category:"exhaustion" },
  { id:17, text:"I can easily create a relaxed atmosphere with the people I work with.", category:"efficacy", reverse:true },
  { id:18, text:"I feel exhilarated after working closely with people.",        category:"efficacy",     reverse:true },
  { id:19, text:"I have accomplished many worthwhile things in this job.",      category:"efficacy",     reverse:true },
  { id:20, text:"I feel like I'm at the end of my rope.",                       category:"exhaustion" },
  { id:21, text:"In my work, I deal with emotional problems very calmly.",      category:"efficacy",     reverse:true },
  { id:22, text:"I feel that people blame me for some of their problems.",      category:"depersonalization" },
];

const FREQ = ['Never','Rarely','Sometimes','Often','Very Often','Always'];
const CHUNK = 6;

function severity(exh:number, dep:number, eff:number) {
  const score = (exh*0.4 + dep*0.3 + (5-eff)*0.3) * 20;
  if (score >= 70) return { level:'Severe Burnout',   color:'var(--coral)',   icon:'🔴', action:'Seek professional support immediately.' };
  if (score >= 50) return { level:'Moderate Burnout', color:'var(--amber)',   icon:'🟡', action:'Reduce workload and prioritise self-care.' };
  if (score >= 30) return { level:'Mild Burnout',     color:'#fbbf24',        icon:'🟠', action:'Set boundaries and monitor stress levels.' };
  return             { level:'No Burnout',           color:'var(--emerald)', icon:'🟢', action:'Continue your healthy habits and self-care.' };
}

export default function BurnoutCheck() {
  const { setDB }     = useUserDB();
  const [page,  setPage]  = useState(0);
  const [answers,setAns]  = useState<Record<number,number>>({});
  const [result, setResult]= useState<any>(null);
  const [loading,setLoad]  = useState(false);

  const totalPages = Math.ceil(QUESTIONS.length / CHUNK);
  const visible    = QUESTIONS.slice(page * CHUNK, (page+1) * CHUNK);
  const allDone    = QUESTIONS.every(q => answers[q.id] !== undefined);

  const submit = async () => {
    setLoad(true);
    const exh = QUESTIONS.filter(q=>q.category==='exhaustion').reduce((s,q)=>s+(answers[q.id]||0),0)/
                QUESTIONS.filter(q=>q.category==='exhaustion').length;
    const dep = QUESTIONS.filter(q=>q.category==='depersonalization').reduce((s,q)=>s+(answers[q.id]||0),0)/
                QUESTIONS.filter(q=>q.category==='depersonalization').length;
    const eff = QUESTIONS.filter(q=>q.category==='efficacy').reduce((s,q)=>s+(answers[q.id]||0),0)/
                QUESTIONS.filter(q=>q.category==='efficacy').length;

    const sev   = severity(exh, dep, eff);
    const score = Math.round((exh*0.4 + dep*0.3 + (5-eff)*0.3)*20);

    // AI explanation
    let explanation = '';
    try {
      const r = await analyzeText(
        `Burnout assessment: exhaustion=${exh.toFixed(1)}/5, depersonalization=${dep.toFixed(1)}/5, personal efficacy=${eff.toFixed(1)}/5. Level: ${sev.level}.`
      );
      explanation = r.explanation;
    } catch {}

    const res = { exh, dep, eff, score, ...sev, explanation };
    setResult(res);
    setDB(prev => ({
      ...prev,
      assessments: [{ id:Date.now()+'', userId:'me', type:'Maslach Burnout Inventory', totalScore:score, severity:sev.level, riskLevel:score>=50?'high':score>=30?'moderate':'low', timestamp:new Date().toISOString() }, ...prev.assessments],
      sessionCount: prev.sessionCount+1, points: prev.points+20,
    }));
    setLoad(false);
    toast.success('Burnout assessment complete!');
  };

  return (
    <div className="p-6 min-h-full space-y-5" style={{ background:'var(--void)' }}>
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background:'var(--coral)15', border:'1px solid var(--coral)40' }}>
          <Flame className="w-5 h-5" style={{ color:'var(--coral)' }}/>
        </div>
        <div>
          <h1 className="font-display text-lg font-bold" style={{ color:'var(--text-1)' }}>Burnout Assessment</h1>
          <p className="text-xs" style={{ color:'var(--text-2)' }}>Maslach Burnout Inventory (MBI) — 22 questions · AI-powered analysis</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!result ? (
          <motion.div key="quiz" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}>
            {/* Progress */}
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono" style={{ color:'var(--text-3)' }}>
                Page {page+1} of {totalPages} · {Object.keys(answers).length}/{QUESTIONS.length} answered
              </span>
              <span className="text-xs font-mono" style={{ color:'var(--text-3)' }}>
                {Math.round(Object.keys(answers).length/QUESTIONS.length*100)}%
              </span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden mb-5" style={{ background:'var(--border)' }}>
              <motion.div animate={{ width:`${Object.keys(answers).length/QUESTIONS.length*100}%` }} transition={{ duration:0.3 }}
                className="h-full rounded-full" style={{ background:'var(--coral)' }}/>
            </div>

            <div className="space-y-4">
              {visible.map((q, qi) => (
                <motion.div key={q.id} initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} transition={{ delay:qi*0.06 }}
                  className="rounded-xl p-4" style={{ background:'var(--panel)', border:`1px solid ${answers[q.id]!==undefined?'var(--coral)30':'var(--border)'}` }}>
                  <div className="flex items-start gap-3 mb-3">
                    <span className="text-xs font-mono px-2 py-0.5 rounded flex-shrink-0 mt-0.5" style={{ background:'var(--coral)15', border:'1px solid var(--coral)30', color:'var(--coral)' }}>Q{q.id}</span>
                    <p className="text-sm leading-relaxed" style={{ color:'var(--text-1)' }}>{q.text}</p>
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {FREQ.map((f, fi) => (
                      <button key={fi} onClick={() => setAns(a => ({...a,[q.id]:fi}))}
                        className="py-1.5 rounded-lg text-[10px] font-medium transition-all"
                        style={{
                          background: answers[q.id]===fi ? 'var(--coral)' : 'var(--void)',
                          border: `1px solid ${answers[q.id]===fi ? 'var(--coral)' : 'var(--border)'}`,
                          color: answers[q.id]===fi ? '#fff' : 'var(--text-3)',
                        }}>
                        {f}
                      </button>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Nav */}
            <div className="flex items-center justify-between mt-5">
              <button onClick={() => setPage(p => Math.max(0, p-1))} disabled={page===0}
                className="px-4 py-2 rounded-lg text-sm" style={{ border:'1px solid var(--border)', color:'var(--text-2)', opacity:page===0?0.4:1 }}>
                ← Previous
              </button>
              {page < totalPages-1 ? (
                <button onClick={() => setPage(p => p+1)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background:'var(--coral)15', border:'1px solid var(--coral)40', color:'var(--coral)' }}>
                  Next →
                </button>
              ) : (
                <button onClick={submit} disabled={!allDone || loading}
                  className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-bold"
                  style={{ background:allDone&&!loading?'var(--coral)':'var(--border)', color:allDone&&!loading?'#fff':'var(--text-3)' }}>
                  {loading ? <><Brain className="w-4 h-4 animate-pulse"/>Analysing…</> : '✓ Submit Assessment'}
                </button>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div key="result" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} className="space-y-4">
            {/* Score card */}
            <div className="rounded-xl p-6 text-center" style={{ background:'var(--panel)', border:`2px solid ${result.color}40` }}>
              <div className="text-5xl mb-3">{result.icon}</div>
              <h2 className="font-display text-2xl font-black mb-1" style={{ color:result.color }}>{result.level}</h2>
              <p className="text-4xl font-mono font-bold mb-2" style={{ color:'var(--text-1)' }}>{result.score}<span className="text-base font-normal" style={{ color:'var(--text-3)'}}>/100</span></p>
              <p className="text-sm" style={{ color:'var(--text-2)' }}>{result.action}</p>
            </div>

            {/* Sub-scores */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label:'Emotional Exhaustion', value:result.exh, max:5, color:'var(--coral)',   tip:'Higher = worse' },
                { label:'Depersonalization',     value:result.dep, max:5, color:'var(--amber)',   tip:'Higher = worse' },
                { label:'Personal Efficacy',     value:result.eff, max:5, color:'var(--emerald)', tip:'Higher = better' },
              ].map(s => (
                <div key={s.label} className="rounded-xl p-4" style={{ background:'var(--panel)', border:'1px solid var(--border)' }}>
                  <p className="text-xs font-medium mb-2" style={{ color:'var(--text-2)' }}>{s.label}</p>
                  <p className="text-2xl font-display font-bold mb-1" style={{ color:s.color }}>{s.value.toFixed(1)}<span className="text-xs" style={{ color:'var(--text-3)'}}>/5</span></p>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background:'var(--void)' }}>
                    <motion.div animate={{ width:`${(s.value/s.max)*100}%` }} transition={{ duration:0.6 }}
                      className="h-full rounded-full" style={{ background:s.color }}/>
                  </div>
                  <p className="text-[10px] mt-1" style={{ color:'var(--text-3)' }}>{s.tip}</p>
                </div>
              ))}
            </div>

            {result.explanation && (
              <div className="rounded-xl p-4" style={{ background:'var(--panel)', border:'1px solid var(--border)' }}>
                <p className="text-xs font-semibold mb-1" style={{ color:'var(--text-2)' }}>AI Analysis</p>
                <p className="text-sm leading-relaxed" style={{ color:'var(--text-2)' }}>{result.explanation}</p>
              </div>
            )}

            <button onClick={() => { setResult(null); setPage(0); setAns({}); }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm" style={{ border:'1px solid var(--border)', color:'var(--text-2)' }}>
              <RotateCcw className="w-4 h-4"/>Retake Assessment
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
