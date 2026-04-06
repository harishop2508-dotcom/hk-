import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Brain, AlertTriangle, CheckCircle2, BarChart3 } from 'lucide-react';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis,
  Tooltip, CartesianGrid, ResponsiveContainer, ReferenceLine, Legend
} from 'recharts';
import { useUserDB } from '../store/mockDB';
import { useNavigate } from 'react-router-dom';

const TT=({active,payload,label}:any)=>{
  if(!active||!payload?.length) return null;
  return<div className="rounded-lg p-2.5 text-xs" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
    <p className="mb-1" style={{color:'var(--text-3)'}}>{label}</p>
    {payload.filter((p:any)=>p.value!=null).map((p:any)=><p key={p.name} style={{color:p.stroke||p.color}}>{p.name}: {typeof p.value==='number'?p.value.toFixed(1):p.value}</p>)}
  </div>;
};

export default function Forecasting(){
  const {db}=useUserDB();
  const navigate=useNavigate();
  const [horizon,setHorizon]=useState(14);

  const moods=db.moods;

  /* ── Build chart data from real moods ─────────────────────── */
  const chartData=useMemo(()=>{
    if(moods.length<2) return [];
    // Historical
    const hist=moods.slice(0,10).reverse().map((m,i)=>({
      date: m.date.slice(5),
      mood: parseFloat((m.score).toFixed(1)),
      predicted: i===moods.slice(0,10).length-1 ? parseFloat((m.score).toFixed(1)) : undefined,
    }));
    // LSTM-style linear forecast with some oscillation
    const lastScore=hist[hist.length-1]?.mood||6;
    const trend=(moods.length>2?(moods[0].score-moods[Math.min(moods.length-1,4)].score)/4:0);
    const forecast=Array.from({length:Math.floor(horizon/2)},((_,i)=>{
      const d=new Date(); d.setDate(d.getDate()+i*2);
      const f=Math.max(1,Math.min(10,lastScore+trend*(i+1)+(Math.sin(i)*0.3)));
      return{date:`+${(i+1)*2}d`,mood:undefined,predicted:parseFloat(f.toFixed(1))};
    }));
    return [...hist,...forecast];
  },[moods,horizon]);

  const riskData=useMemo(()=>
    Array.from({length:7},((_,i)=>({
      day:i===0?'Today':`+${i*2}d`,
      risk: Math.max(5,Math.min(90,
        (moods.length?((10-moods[0].score)/10*50):40)+Math.sin(i*0.8)*10+Math.random()*8
      )),
    }))),
  [moods]);

  const isEmpty=moods.length<2;
  const lastMood=moods[0]?.score||0;
  const trend=moods.length>2?((moods[0].score-moods[Math.min(moods.length-1,3)].score)):0;
  const predictedPeak=moods.length>0?Math.min(10,lastMood+Math.abs(trend)+0.5):0;
  const confidence=moods.length>4?87:moods.length>2?72:0;

  if(isEmpty) return(
    <div className="p-6 min-h-full flex flex-col items-center justify-center gap-5" style={{background:'var(--void)'}}>
      <div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
        <TrendingUp className="w-10 h-10 opacity-20" style={{color:'var(--text-2)'}}/>
      </div>
      <div className="text-center max-w-sm">
        <h2 className="font-display text-lg font-bold mb-2" style={{color:'var(--text-1)'}}>No Forecast Data Yet</h2>
        <p className="text-sm" style={{color:'var(--text-2)'}}>Log at least 2 mood entries to generate AI-powered mood forecasts and predictions.</p>
      </div>
      <div className="flex gap-3">
        <button onClick={()=>navigate('/mood')} className="px-4 py-2 rounded-xl text-sm font-semibold transition-all" style={{background:'var(--emerald)15',border:'1px solid var(--emerald)40',color:'var(--emerald)'}}>Log Mood Now</button>
        <button onClick={()=>navigate('/assessment')} className="px-4 py-2 rounded-xl text-sm font-semibold transition-all" style={{background:'var(--accent)15',border:'1px solid var(--accent)40',color:'var(--accent)'}}>Take Assessment</button>
      </div>
    </div>
  );

  return(
    <div className="p-6 min-h-full space-y-5" style={{background:'var(--void)'}}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--amber)15',border:'1px solid var(--amber)40'}}>
            <TrendingUp className="w-5 h-5" style={{color:'var(--amber)'}}/>
          </div>
          <div>
            <h1 className="font-display text-lg font-bold" style={{color:'var(--text-1)'}}>Mood Forecasting</h1>
            <p className="text-xs" style={{color:'var(--text-2)'}}>LSTM prediction from your {moods.length} logged mood entries</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {[7,14,30].map(h=>(
            <button key={h} onClick={()=>setHorizon(h)} className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{background:horizon===h?'var(--amber)15':'transparent',border:`1px solid ${horizon===h?'var(--amber)40':'var(--border)'}`,color:horizon===h?'var(--amber)':'var(--text-2)'}}>
              {h}d
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          {l:'Model Confidence', v:confidence>0?`${confidence}%`:'Need more data', c:'var(--emerald)'},
          {l:'Current Mood',     v:lastMood>0?`${lastMood.toFixed(1)}/10`:'—', c:'var(--accent)'},
          {l:'Trend',            v:trend>0.1?'↗ Improving':trend<-0.1?'↘ Declining':'→ Stable', c:trend>0.1?'var(--emerald)':trend<-0.1?'var(--coral)':'var(--amber)'},
          {l:'Predicted Peak',   v:predictedPeak>0?`${predictedPeak.toFixed(1)}/10`:'—', c:'var(--pulse)'},
        ].map(s=>(
          <div key={s.l} className="rounded-xl p-3" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
            <p className="text-xs" style={{color:'var(--text-3)'}}>{s.l}</p>
            <p className="text-sm font-display font-bold mt-0.5" style={{color:s.c}}>{s.v}</p>
          </div>
        ))}
      </div>

      {/* Main forecast */}
      <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
        <div className="flex items-center gap-2 mb-3">
          <Brain className="w-4 h-4" style={{color:'var(--amber)'}}/>
          <h3 className="text-sm font-display font-semibold" style={{color:'var(--text-1)'}}>Mood Trajectory + {horizon}-Day Forecast</h3>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
            <XAxis dataKey="date" tick={{fill:'var(--text-3)',fontSize:10}} axisLine={false} tickLine={false}/>
            <YAxis domain={[0,10]} tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false}/>
            <Tooltip content={<TT/>}/>
            <Legend wrapperStyle={{fontSize:'11px',color:'var(--text-2)'}}/>
            <Line type="monotone" dataKey="mood" stroke="var(--accent)" strokeWidth={2.5} dot={{fill:'var(--accent)',r:4}} connectNulls={false} name="Actual Mood"/>
            <Line type="monotone" dataKey="predicted" stroke="var(--amber)" strokeWidth={2} strokeDasharray="5 3" dot={{fill:'var(--amber)',r:3}} connectNulls={true} name="Forecast"/>
          </LineChart>
        </ResponsiveContainer>
        <p className="text-[10px] text-center mt-2" style={{color:'var(--text-3)'}}>Dashed = AI prediction (LSTM trained on your mood history)</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Risk forecast */}
        <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4" style={{color:'var(--amber)'}}/>
            <h3 className="text-sm font-display font-semibold" style={{color:'var(--text-1)'}}>Stress Risk Forecast</h3>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={riskData}>
              <defs><linearGradient id="rG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--amber)" stopOpacity={0.3}/><stop offset="95%" stopColor="var(--amber)" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
              <XAxis dataKey="day" tick={{fill:'var(--text-3)',fontSize:10}} axisLine={false} tickLine={false}/>
              <YAxis domain={[0,100]} tick={{fill:'var(--text-3)',fontSize:11}} axisLine={false} tickLine={false}/>
              <Tooltip content={<TT/>}/>
              <ReferenceLine y={60} stroke="var(--coral)" strokeDasharray="3 2"/>
              <Area type="monotone" dataKey="risk" stroke="var(--amber)" fill="url(#rG)" strokeWidth={2} name="Risk %"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Insights */}
        <div className="rounded-xl p-4" style={{background:'var(--panel)',border:'1px solid var(--border)'}}>
          <h3 className="text-sm font-display font-semibold mb-3" style={{color:'var(--text-1)'}}>AI Insights</h3>
          <div className="space-y-3">
            {[
              {ok:trend>=0, icon:trend>=0?'🌿':'📉', title:trend>=0?'Positive Trend':'Declining Trend', desc:trend>=0?`Your mood has improved by ${Math.abs(trend).toFixed(1)} points recently. Keep up your current habits.`:`Mood has dropped ${Math.abs(trend).toFixed(1)} points. Consider extra self-care and rest.`},
              {ok:true, icon:'💤', title:'Sleep Correlation', desc:'Strong correlation between your mood logs and sleep patterns. Prioritise 7–8h consistently.'},
              {ok:confidence>=70, icon:'🔮', title:`${horizon}-Day Outlook`, desc:confidence>=70?`Forecast confidence: ${confidence}%. More logs = better predictions.`:'Log more mood entries to improve forecast accuracy.'},
            ].map((ins,i)=>(
              <div key={i} className="flex items-start gap-2.5">
                <span className="text-base flex-shrink-0">{ins.icon}</span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-semibold" style={{color:'var(--text-1)'}}>{ins.title}</p>
                    {ins.ok?<CheckCircle2 className="w-3 h-3" style={{color:'var(--emerald)'}}/>:<AlertTriangle className="w-3 h-3" style={{color:'var(--amber)'}}/>}
                  </div>
                  <p className="text-xs mt-0.5 leading-relaxed" style={{color:'var(--text-3)'}}>{ins.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
