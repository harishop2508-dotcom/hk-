import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ClipboardList, ChevronRight, ChevronLeft, CheckCircle2, AlertTriangle, Brain, RotateCcw } from 'lucide-react';

const PHQ9 = [
  'Little interest or pleasure in doing things',
  'Feeling down, depressed, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Feeling tired or having little energy',
  'Poor appetite or overeating',
  'Feeling bad about yourself — or that you are a failure',
  'Trouble concentrating on things, such as reading or watching television',
  'Moving or speaking so slowly that others noticed. Or the opposite — being so fidgety or restless',
  'Thoughts that you would be better off dead, or of hurting yourself',
];

const OPTIONS = ['Not at all','Several days','More than half','Nearly every day'];
const OPTION_SCORES = [0,1,2,3];

function scoreSeverity(score: number): { label: string; color: string; risk: string; desc: string } {
  if (score <= 4)  return { label:'Minimal',           color:'text-emerald', risk:'low',      desc:'No significant depression symptoms.' };
  if (score <= 9)  return { label:'Mild',              color:'text-amber',   risk:'low',      desc:'Mild depressive symptoms. Self-care strategies recommended.' };
  if (score <= 14) return { label:'Moderate',          color:'text-amber',   risk:'moderate', desc:'Moderate depression. Consider speaking with a counselor.' };
  if (score <= 19) return { label:'Moderately Severe', color:'text-coral',   risk:'high',     desc:'Significant depression. Professional consultation advised.' };
  return             { label:'Severe',                 color:'text-coral',   risk:'high',     desc:'Severe depression. Immediate professional help recommended.' };
}

export default function Assessment() {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<number[]>(Array(PHQ9.length).fill(-1));
  const [completed, setCompleted] = useState(false);

  const answer = (val: number) => {
    const next = [...answers]; next[current] = val;
    setAnswers(next);
    if (current < PHQ9.length - 1) setTimeout(() => setCurrent(c => c+1), 350);
    else setTimeout(() => setCompleted(true), 350);
  };

  const reset = () => { setAnswers(Array(PHQ9.length).fill(-1)); setCurrent(0); setCompleted(false); };
  const total = answers.reduce((a,b) => a + Math.max(0,b), 0);
  const sev = scoreSeverity(total);
  const progress = (answers.filter(a=>a>=0).length / PHQ9.length) * 100;

  if (completed) {
    return (
      <div className="p-6 min-h-full flex items-center justify-center">
        <motion.div initial={{opacity:0,scale:0.95}} animate={{opacity:1,scale:1}} className="max-w-md w-full space-y-4">
          <div className="glass rounded-2xl p-6 text-center">
            <div className={`w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center border-2 ${total<=9?'border-emerald/40 bg-emerald/10':total<=14?'border-amber/40 bg-amber/10':'border-coral/40 bg-coral/10'}`}>
              <span className={`text-3xl font-display font-black ${sev.color}`}>{total}</span>
            </div>
            <h2 className="font-display text-xl font-bold text-text-primary">PHQ-9 Complete</h2>
            <p className={`text-lg font-semibold mt-1 ${sev.color}`}>{sev.label} Depression</p>
            <p className="text-sm text-text-muted mt-2 leading-relaxed">{sev.desc}</p>
          </div>

          <div className="glass rounded-xl p-4">
            <p className="text-xs text-text-muted font-semibold mb-3">SCORE BREAKDOWN</p>
            <div className="space-y-2">
              {PHQ9.map((q,i)=>(
                <div key={i} className="flex items-center gap-3 text-xs">
                  <span className="text-text-muted w-5 text-right font-mono">{i+1}.</span>
                  <span className="flex-1 text-text-secondary truncate">{q}</span>
                  <span className={`font-mono font-bold w-4 text-center ${answers[i]===0?'text-emerald':answers[i]===1?'text-amber':answers[i]>=2?'text-coral':'text-text-muted'}`}>{answers[i]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass rounded-xl p-4">
            <p className="text-xs text-text-muted font-semibold mb-2">RECOMMENDATIONS</p>
            <div className="space-y-1.5">
              {(total<=4?['Practice daily mindfulness (5–10 min)','Maintain a regular sleep schedule','Stay physically active','Connect with friends and family']:
                total<=9?['Consider journaling your thoughts daily','Practice progressive muscle relaxation','Limit alcohol and caffeine','Set small, achievable daily goals']:
                total<=14?['Schedule a session with a counselor','Try cognitive behavioral techniques','Build a support network','Avoid isolation — stay connected']:
                ['Seek immediate professional help','Contact a mental health helpline','Tell a trusted person how you feel','Consider therapy or psychiatric evaluation']
              ).map((r,i)=>(
                <div key={i} className="flex items-start gap-2">
                  <CheckCircle2 className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${sev.color}`}/>
                  <p className="text-xs text-text-muted leading-relaxed">{r}</p>
                </div>
              ))}
            </div>
          </div>

          <button onClick={reset} className="w-full flex items-center justify-center gap-2 py-2.5 border border-border rounded-xl text-sm text-text-secondary hover:border-accent/30 hover:text-text-primary transition-all">
            <RotateCcw className="w-4 h-4"/>Retake Assessment
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="p-6 min-h-full flex flex-col items-center justify-center">
      <div className="max-w-lg w-full space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center">
            <ClipboardList className="w-5 h-5 text-accent"/>
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-text-primary">PHQ-9 Assessment</h1>
            <p className="text-xs text-text-muted">Patient Health Questionnaire — Depression Screen</p>
          </div>
          <span className="ml-auto text-xs font-mono text-text-muted">{current+1} / {PHQ9.length}</span>
        </div>

        {/* Progress bar */}
        <div className="bg-border rounded-full h-1.5 overflow-hidden">
          <motion.div animate={{width:`${progress}%`}} transition={{duration:0.4}} className="h-full bg-accent rounded-full"/>
        </div>

        {/* Question card */}
        <AnimatePresence mode="wait">
          <motion.div key={current} initial={{opacity:0,x:30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-30}} transition={{duration:0.25}}
            className="glass rounded-2xl p-6">
            <p className="text-xs text-text-muted font-mono mb-3">Over the last 2 weeks, how often have you been bothered by:</p>
            <h2 className="font-display text-lg font-semibold text-text-primary leading-snug mb-6">{PHQ9[current]}</h2>

            <div className="space-y-2.5">
              {OPTIONS.map((opt,i)=>(
                <button key={i} onClick={()=>answer(OPTION_SCORES[i])}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-xl border transition-all text-left ${answers[current]===OPTION_SCORES[i]?'border-accent/50 bg-accent/10 text-accent':'border-border bg-void/50 text-text-secondary hover:border-accent/30 hover:text-text-primary'}`}>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${answers[current]===OPTION_SCORES[i]?'border-accent bg-accent':'border-border'}`}>
                    {answers[current]===OPTION_SCORES[i] && <div className="w-2 h-2 rounded-full bg-void"/>}
                  </div>
                  <span className="text-sm font-medium">{opt}</span>
                  <span className="ml-auto text-xs font-mono opacity-50">{OPTION_SCORES[i]}</span>
                </button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Nav */}
        <div className="flex items-center justify-between">
          <button onClick={()=>setCurrent(c=>Math.max(0,c-1))} disabled={current===0}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border text-sm text-text-muted hover:text-text-secondary hover:border-border/80 transition-all disabled:opacity-30">
            <ChevronLeft className="w-4 h-4"/>Back
          </button>
          <div className="flex gap-1">
            {PHQ9.map((_,i)=>(
              <button key={i} onClick={()=>setCurrent(i)}
                className={`w-2 h-2 rounded-full transition-all ${i===current?'bg-accent w-4':answers[i]>=0?'bg-accent/50':'bg-border'}`}/>
            ))}
          </div>
          {answers[current]>=0 && current<PHQ9.length-1 && (
            <button onClick={()=>setCurrent(c=>c+1)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent/10 border border-accent/30 text-accent text-sm hover:bg-accent/20 transition-all">
              Next<ChevronRight className="w-4 h-4"/>
            </button>
          )}
          {answers[current]>=0 && current===PHQ9.length-1 && (
            <button onClick={()=>setCompleted(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald/10 border border-emerald/30 text-emerald text-sm hover:bg-emerald/20 transition-all">
              <CheckCircle2 className="w-4 h-4"/>Finish
            </button>
          )}
          {answers[current]<0 && <div className="w-20"/>}
        </div>
      </div>
    </div>
  );
}
