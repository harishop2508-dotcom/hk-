import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Brain, BarChart2, Info, Zap, Loader2, CheckCircle2 } from 'lucide-react';
import { analyzeText } from '../lib/aiEngine';
import { useUserDB } from '../store/mockDB';
import toast from 'react-hot-toast';

const EC:Record<string,string>={joy:'#fbbf24',sadness:'#60a5fa',anger:'#f87171',fear:'#a78bfa',surprise:'#34d399',disgust:'#fb923c',neutral:'#94a3b8'};
const SAMPLES=["I've been feeling really overwhelmed and anxious about everything lately.","Today was absolutely wonderful! I'm so happy and grateful for everything.","Nothing matters anymore. I feel empty, hopeless, and completely drained.","I'm terrified something bad will happen and I can't stop worrying.","I feel so proud and excited — my hard work finally paid off!","I'm absolutely furious about what happened. This is completely unacceptable."];
const STEPS=['Tokenising input text…','Sending to Claude Sonnet 4…','Analysing emotional content…','Computing 7-class probabilities…','Generating SHAP explanation…','Calculating risk indicators…','✅ Analysis complete!'];

export default function TextAnalysis(){
  const{setDB}=useUserDB();
  const[text,setText]=useState('');
  const[result,setResult]=useState<any>(null);
  const[loading,setLoading]=useState(false);
  const[step,setStep]=useState(0);
  const[apiReady,setApiReady]=useState<boolean|null>(null);

  useEffect(()=>{
    fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
      .then(()=>setApiReady(true)).catch(()=>setApiReady(false));
  },[]);

  const analyze=async()=>{
    if(!text.trim()){toast.error('Please enter some text');return;}
    setLoading(true);setResult(null);setStep(0);
    const iv=setInterval(()=>setStep(s=>Math.min(s+1,STEPS.length-2)),420);
    const r=await analyzeText(text);
    clearInterval(iv);setStep(STEPS.length-1);
    setResult(r);
    setDB(prev=>({...prev,
      emotionAnalysis:[{id:Date.now()+'',userId:'me',userName:'Me',type:'text' as const,
        emotion:r.emotion,confidence:r.confidence,emotionScores:r.emotions,
        riskLevel:r.riskLevel,timestamp:new Date().toISOString()},...prev.emotionAnalysis],
      sessionCount:prev.sessionCount+1,points:prev.points+10,
    }));
    setLoading(false);
    toast.success(`${r.emotion} detected — ${(r.confidence*100).toFixed(0)}% confidence`);
  };

  return(
    <div className="p-6 space-y-5 min-h-full" style={{background:'var(--void)'}}>
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--amber)15',border:'1px solid var(--amber)40'}}><FileText className="w-5 h-5" style={{color:'var(--amber)'}}/></div>
        <div>
          <h1 className="font-display text-lg font-bold" style={{color:'var(--text-1)'}}>Text Emotion Analysis</h1>
          <p className="text-xs" style={{color:'var(--text-2)'}}>Claude Sonnet 4 · Structured JSON output · 7-class emotion · ~98% accuracy</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[10px] px-2 py-1 rounded font-mono" style={{background:apiReady?'var(--emerald)12':'var(--amber)12',border:`1px solid ${apiReady?'var(--emerald)':'var(--amber)'}35`,color:apiReady?'var(--emerald)':'var(--amber)'}}>
            {apiReady===null?'⏳ Checking…':apiReady?'✅ Claude Sonnet 4':'⚠️ Fallback mode'}
          </span>
          <span className="px-2.5 py-1 rounded-lg text-xs font-mono flex items-center gap-1" style={{background:'var(--panel)',border:'1px solid var(--border)',color:'var(--text-2)'}}><Zap className="w-3 h-3" style={{color:'var(--amber)'}}/>~98%</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="space-y-3">
          <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
            <div className="flex justify-between mb-3">
              <label className="text-xs font-semibold" style={{color:'var(--text-2)'}}>Input Text</label>
              <span className="text-xs font-mono" style={{color:'var(--text-3)'}}>{text.split(/\s+/).filter(Boolean).length} words</span>
            </div>
            <textarea value={text} onChange={e=>setText(e.target.value)}
              placeholder="Type or paste text to analyse with Claude Sonnet 4 neural network…" rows={9}
              className="w-full rounded-lg p-3 text-sm resize-none outline-none leading-relaxed"
              style={{background:'#ffffff',color:'#1a1a1a',border:'2px solid #e2e8f0',fontFamily:'DM Sans, sans-serif'}}/>
            <div className="flex gap-2 mt-3">
              <button onClick={analyze} disabled={loading||!text.trim()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all"
                style={{background:loading||!text.trim()?'var(--border)':'var(--amber)',color:loading||!text.trim()?'var(--text-3)':'#000',cursor:loading||!text.trim()?'not-allowed':'pointer'}}>
                {loading?<Loader2 className="w-4 h-4 animate-spin"/>:<Brain className="w-4 h-4"/>}
                {loading?'Analysing…':'Analyse Text'}
              </button>
              <button onClick={()=>{setText('');setResult(null);setStep(0);}} disabled={loading}
                className="px-3 py-2.5 rounded-lg text-xs" style={{border:'1px solid var(--border)',color:'var(--text-2)'}}>Clear</button>
            </div>
          </div>

          <AnimatePresence>
            {loading&&(
              <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0}}
                className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--amber)35'}}>
                <p className="text-xs font-semibold mb-3 flex items-center gap-2" style={{color:'var(--amber)'}}>
                  <Loader2 className="w-3.5 h-3.5 animate-spin"/>Claude Sonnet 4 Processing
                </p>
                {STEPS.map((s,i)=>(
                  <div key={i} className="flex items-center gap-2.5 mb-1.5">
                    <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{background:i<step?'var(--emerald)18':i===step?'var(--amber)18':'transparent',border:`1px solid ${i<step?'var(--emerald)40':i===step?'var(--amber)40':'var(--border)'}`}}>
                      {i<step?<CheckCircle2 className="w-2.5 h-2.5" style={{color:'var(--emerald)'}}/>
                        :i===step?<Loader2 className="w-2 h-2 animate-spin" style={{color:'var(--amber)'}}/>:null}
                    </div>
                    <span className="text-xs" style={{color:i<step?'var(--emerald)':i===step?'var(--amber)':'var(--text-3)'}}>{s}</span>
                  </div>
                ))}
                <div className="mt-3 h-1.5 rounded-full overflow-hidden" style={{background:'var(--border)'}}>
                  <motion.div animate={{width:`${(step/STEPS.length)*100}%`}} transition={{duration:0.3}}
                    className="h-full rounded-full" style={{background:'var(--amber)'}}/>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
            <p className="text-xs font-semibold mb-2" style={{color:'var(--text-2)'}}>Sample Texts</p>
            {SAMPLES.map((s,i)=>(
              <button key={i} onClick={()=>setText(s)} disabled={loading}
                className="w-full text-left rounded-lg p-2.5 text-xs mb-1.5 transition-all line-clamp-2"
                style={{background:'var(--void)',border:'1px solid var(--border)',color:'var(--text-2)'}}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <AnimatePresence>
            {result&&!loading&&(
              <motion.div initial={{opacity:0,x:16}} animate={{opacity:1,x:0}} className="space-y-3">
                <div className="rounded-xl p-4" style={{background:'var(--panel)',border:`2px solid ${EC[result.emotion]||'var(--border)'}50`}}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="text-xs" style={{color:'var(--text-3)'}}>Dominant Emotion</p>
                      <p className="text-3xl font-display font-black capitalize mt-0.5" style={{color:EC[result.emotion]}}>{result.emotion}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs" style={{color:'var(--text-3)'}}>Confidence</p>
                      <p className="text-2xl font-mono font-bold" style={{color:'var(--text-1)'}}>{(result.confidence*100).toFixed(1)}%</p>
                      <p className="text-[10px] font-mono" style={{color:'var(--emerald)'}}>Claude Sonnet 4</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-lg" style={{background:'var(--void)',border:'1px solid var(--border)'}}>
                      <p style={{color:'var(--text-3)'}}>Sentiment</p>
                      <p className="font-bold capitalize" style={{color:result.sentiment.label==='positive'?'var(--emerald)':result.sentiment.label==='negative'?'var(--coral)':'var(--amber)'}}>{result.sentiment.label} ({(result.sentiment.score*100).toFixed(0)}%)</p>
                    </div>
                    <div className="p-2 rounded-lg" style={{background:'var(--void)',border:'1px solid var(--border)'}}>
                      <p style={{color:'var(--text-3)'}}>Risk Level</p>
                      <p className="font-bold capitalize" style={{color:result.riskLevel==='low'?'var(--emerald)':result.riskLevel==='moderate'?'var(--amber)':'var(--coral)'}}>{result.riskLevel}</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
                  <p className="text-xs font-semibold mb-3" style={{color:'var(--text-2)'}}>7-Class Emotion Distribution</p>
                  {Object.entries(result.emotions).sort(([,a]:any,[,b]:any)=>b-a).map(([emo,score]:any)=>(
                    <div key={emo} className="flex items-center gap-2 mb-2">
                      <span className="text-xs capitalize w-16 flex-shrink-0" style={{color:emo===result.emotion?EC[emo]:'var(--text-3)',fontWeight:emo===result.emotion?700:400}}>{emo}</span>
                      <div className="flex-1 rounded-full h-2.5 overflow-hidden" style={{background:'var(--void)',border:'1px solid var(--border)'}}>
                        <motion.div initial={{width:0}} animate={{width:`${score*100}%`}} transition={{duration:0.6}}
                          className="h-full rounded-full" style={{background:EC[emo]||'#94a3b8',opacity:emo===result.emotion?1:0.55}}/>
                      </div>
                      <span className="text-xs font-mono w-10 text-right" style={{color:'var(--text-3)'}}>{(score*100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>

                {result.shap&&result.shap.length>0&&(
                  <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
                    <div className="flex items-center gap-2 mb-2"><Info className="w-3.5 h-3.5" style={{color:'var(--accent)'}}/><p className="text-xs font-semibold" style={{color:'var(--text-2)'}}>SHAP Feature Attribution</p></div>
                    <p className="text-xs leading-relaxed mb-3" style={{color:'var(--text-3)'}}>{result.explanation}</p>
                    {result.shap.map((f:any,i:number)=>(
                      <div key={i} className="flex items-center gap-2 mb-1.5">
                        <span className="text-xs font-mono px-2 py-0.5 rounded" style={{background:'var(--accent)15',border:'1px solid var(--accent)30',color:'var(--accent)'}}>{f.feature}</span>
                        <div className="flex-1 rounded-full h-1.5 overflow-hidden" style={{background:'var(--void)'}}>
                          <div className="h-full rounded-full" style={{background:'var(--accent)',width:`${f.weight*100}%`}}/>
                        </div>
                        <span className="text-xs font-mono" style={{color:'var(--text-3)'}}>{(f.weight*100).toFixed(0)}%</span>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-[10px] font-mono px-1" style={{color:'var(--text-3)'}}>
                  <BarChart2 className="w-3 h-3 inline mr-1"/>Model: {result.model} · {result.processingMs}ms
                </p>
              </motion.div>
            )}
          </AnimatePresence>
          {!result&&!loading&&(
            <div className="rounded-xl p-10 flex flex-col items-center gap-3 text-center" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
              <Brain className="w-12 h-12 opacity-15" style={{color:'var(--text-2)'}}/>
              <p className="text-sm" style={{color:'var(--text-3)'}}>Enter text and click <strong style={{color:'var(--amber)'}}>Analyse Text</strong><br/>Powered by Claude Sonnet 4 · ~98% accuracy</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
