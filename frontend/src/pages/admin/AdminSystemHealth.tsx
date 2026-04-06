import React, { useState, useEffect } from 'react';
import { Server, Cpu, HardDrive, Wifi, CheckCircle2, AlertTriangle, Activity } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';

const genLatency = () => Array.from({length:12},(_,i)=>({time:`-${(11-i)*5}s`,api:Math.floor(80+Math.random()*80),ai:Math.floor(200+Math.random()*200)}));

export default function AdminSystemHealth() {
  const [latency, setLatency] = useState(genLatency());
  const [tick, setTick] = useState(0);

  useEffect(()=>{
    const id = setInterval(()=>{
      setLatency(prev=>[...prev.slice(1),{time:'now',api:Math.floor(80+Math.random()*80),ai:Math.floor(200+Math.random()*200)}]);
      setTick(t=>t+1);
    },3000);
    return ()=>clearInterval(id);
  },[]);

  const services = [
    {name:'Backend API',      port:5000, status:'healthy', latency:'142ms', uptime:'99.98%', icon:Server},
    {name:'AI Engine',        port:5001, status:'healthy', latency:'387ms', uptime:'99.91%', icon:Cpu},
    {name:'MongoDB Local',    port:27017,status:'healthy', latency:'12ms',  uptime:'99.99%', icon:HardDrive},
    {name:'MongoDB Atlas',    port:0,    status:'healthy', latency:'48ms',  uptime:'99.95%', icon:Wifi},
    {name:'Socket.io',        port:5000, status:'healthy', latency:'8ms',   uptime:'99.97%', icon:Activity},
  ];

  const TT = ({active,payload,label}:any) => {
    if(!active||!payload?.length) return null;
    return <div className="glass rounded-lg p-2 text-xs"><p className="text-text-muted mb-1">{label}</p>{payload.map((p:any)=><p key={p.name} style={{color:p.color}}>{p.name}: {p.value}ms</p>)}</div>;
  };

  return (
    <div className="p-6 min-h-full space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-emerald/10 border border-emerald/20 flex items-center justify-center">
          <Server className="w-5 h-5 text-emerald"/>
        </div>
        <div>
          <h1 className="font-display text-lg font-bold text-text-primary">System Health Monitor</h1>
          <p className="text-xs text-text-muted">Real-time infrastructure status</p>
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs text-emerald font-mono">
          <div className="w-2 h-2 rounded-full bg-emerald animate-pulse"/>All Systems Operational
        </div>
      </div>

      {/* Service cards */}
      <div className="grid grid-cols-5 gap-3">
        {services.map((s,i)=>{
          const Icon = s.icon;
          return (
            <div key={i} className="glass rounded-xl p-3 text-center">
              <div className="w-8 h-8 mx-auto mb-2 rounded-lg bg-emerald/10 border border-emerald/20 flex items-center justify-center">
                <Icon className="w-4 h-4 text-emerald"/>
              </div>
              <p className="text-xs font-semibold text-text-primary leading-tight">{s.name}</p>
              {s.port>0 && <p className="text-[10px] text-text-muted">:{s.port}</p>}
              <div className="flex items-center justify-center gap-1 mt-1.5">
                <CheckCircle2 className="w-3 h-3 text-emerald"/>
                <span className="text-[10px] text-emerald font-semibold">{s.status}</span>
              </div>
              <p className="text-[10px] text-text-muted mt-0.5">{s.latency}</p>
            </div>
          );
        })}
      </div>

      {/* Live latency chart */}
      <div className="glass rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-display font-semibold text-text-primary">Live Response Latency</h3>
          <span className="text-xs text-text-muted font-mono">Updates every 3s</span>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={latency}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1a2540"/>
            <XAxis dataKey="time" tick={{fill:'#4a5568',fontSize:10}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fill:'#4a5568',fontSize:11}} axisLine={false} tickLine={false}/>
            <Tooltip content={<TT/>}/>
            <Line type="monotone" dataKey="api" stroke="#00d4ff" strokeWidth={2} dot={false} name="API (ms)" isAnimationActive={false}/>
            <Line type="monotone" dataKey="ai"  stroke="#7c3aed" strokeWidth={2} dot={false} name="AI Engine (ms)" isAnimationActive={false}/>
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* System metrics */}
      <div className="grid grid-cols-3 gap-4">
        {[
          {label:'API Uptime',      value:'99.98%', sub:'Last 30 days',           color:'#10b981'},
          {label:'Avg API Latency', value:'142ms',  sub:'P95: 287ms',             color:'#00d4ff'},
          {label:'Error Rate',      value:'0.02%',  sub:'2 errors / 10,000 reqs', color:'#f59e0b'},
          {label:'Requests Today',  value:'2,847',  sub:'+12% vs yesterday',      color:'#7c3aed'},
          {label:'MongoDB Queries', value:'48,291', sub:'Avg 12ms',               color:'#00d4ff'},
          {label:'Atlas Sync Lag',  value:'< 2s',   sub:'Real-time replication',  color:'#10b981'},
        ].map(m=>(
          <div key={m.label} className="glass rounded-xl p-4">
            <p className="text-xs text-text-muted">{m.label}</p>
            <p className="text-2xl font-display font-bold mt-1" style={{color:m.color}}>{m.value}</p>
            <p className="text-xs text-text-muted mt-0.5">{m.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
