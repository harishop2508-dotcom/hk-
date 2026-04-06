import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, AlertTriangle, CheckCircle2, XCircle, Filter } from 'lucide-react';

const ALERTS_DATA = [
  {_id:'1',type:'crisis',     severity:'critical',message:'Crisis indicator in chat — user: Demo User',    user:'Demo User',  resolved:false,createdAt:'2026-03-21 10:42'},
  {_id:'2',type:'mood_drop',  severity:'warning', message:'Mood score < 4 for 3 consecutive days',        user:'Alice Johnson',resolved:false,createdAt:'2026-03-20 22:10'},
  {_id:'3',type:'high_stress',severity:'warning', message:'Stress level consistently above 7/10',         user:'Bob Smith',  resolved:false,createdAt:'2026-03-20 18:34'},
  {_id:'4',type:'anomaly',    severity:'warning', message:'Unusual activity pattern detected',            user:'Carol Davis', resolved:true, createdAt:'2026-03-19 14:22'},
  {_id:'5',type:'inactivity', severity:'info',    message:'No activity for 7+ days',                     user:'David Wilson',resolved:false,createdAt:'2026-03-18 09:00'},
  {_id:'6',type:'milestone',  severity:'info',    message:'User achieved 30-day streak',                  user:'Demo User',  resolved:true, createdAt:'2026-03-17 20:00'},
];

const SEV_COLOR: Record<string,string> = {critical:'text-coral bg-coral/10 border-coral/30',warning:'text-amber bg-amber/10 border-amber/30',info:'text-accent bg-accent/10 border-accent/30'};
const TYPE_ICON: Record<string,string> = {crisis:'🆘',mood_drop:'😔',high_stress:'😰',anomaly:'⚠️',inactivity:'💤',milestone:'🏆'};

export default function AdminAlerts() {
  const [alerts, setAlerts] = useState(ALERTS_DATA);
  const [filter, setFilter] = useState<'all'|'critical'|'warning'|'info'>('all');

  const resolve = (id: string) => setAlerts(a=>a.map(al=>al._id===id?{...al,resolved:true}:al));
  const dismiss = (id: string) => setAlerts(a=>a.filter(al=>al._id!==id));
  const filtered = alerts.filter(a=>filter==='all'||a.severity===filter);

  return (
    <div className="p-6 min-h-full space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber/10 border border-amber/20 flex items-center justify-center">
            <Bell className="w-5 h-5 text-amber"/>
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-text-primary">Alert Management</h1>
            <p className="text-xs text-text-muted">{alerts.filter(a=>!a.resolved).length} active · {alerts.filter(a=>a.severity==='critical'&&!a.resolved).length} critical</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {(['all','critical','warning','info'] as const).map(f=>(
            <button key={f} onClick={()=>setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs capitalize font-medium transition-all ${filter===f?'bg-accent/10 border border-accent/30 text-accent':'text-text-muted border border-transparent hover:border-border'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          {l:'Total Alerts',   v:alerts.length,                            c:'#00d4ff'},
          {l:'Critical',       v:alerts.filter(a=>a.severity==='critical').length, c:'#ef4444'},
          {l:'Unresolved',     v:alerts.filter(a=>!a.resolved).length,     c:'#f59e0b'},
          {l:'Resolved',       v:alerts.filter(a=>a.resolved).length,      c:'#10b981'},
        ].map(s=>(
          <div key={s.l} className="glass rounded-xl p-3 text-center">
            <p className="text-xs text-text-muted">{s.l}</p>
            <p className="text-xl font-display font-bold mt-0.5" style={{color:s.c}}>{s.v}</p>
          </div>
        ))}
      </div>

      {/* Alert list */}
      <div className="space-y-2.5">
        {filtered.map((alert,i)=>(
          <motion.div key={alert._id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}}
            className={`glass rounded-xl p-4 flex items-start gap-3 ${alert.resolved?'opacity-50':''}`}>
            <div className="text-xl flex-shrink-0 mt-0.5">{TYPE_ICON[alert.type]||'⚠️'}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${SEV_COLOR[alert.severity]}`}>
                  {alert.severity.toUpperCase()}
                </span>
                <span className="text-[10px] text-text-muted capitalize">{alert.type.replace('_',' ')}</span>
                <span className="text-[10px] text-text-muted ml-auto font-mono">{alert.createdAt}</span>
              </div>
              <p className="text-sm text-text-primary font-medium">{alert.message}</p>
              <p className="text-xs text-text-muted mt-0.5">User: {alert.user}</p>
              {alert.resolved && <p className="text-xs text-emerald mt-1">✓ Resolved</p>}
            </div>
            {!alert.resolved && (
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={()=>resolve(alert._id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald/10 border border-emerald/30 text-emerald rounded-lg text-xs hover:bg-emerald/20 transition-all">
                  <CheckCircle2 className="w-3 h-3"/>Resolve
                </button>
                <button onClick={()=>dismiss(alert._id)}
                  className="p-1.5 rounded-lg border border-border text-text-muted hover:text-coral hover:border-coral/30 transition-all">
                  <XCircle className="w-3.5 h-3.5"/>
                </button>
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
