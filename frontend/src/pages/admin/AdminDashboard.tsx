import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Users, Brain, Bell, Database, Activity, TrendingUp, Server, ArrowUp, CloudLightning } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { adminAPI } from '../../utils/api';

const userGrowth = [
  { month: 'Oct', users: 24 }, { month: 'Nov', users: 38 }, { month: 'Dec', users: 52 },
  { month: 'Jan', users: 71 }, { month: 'Feb', users: 89 }, { month: 'Mar', users: 112 },
];
const apiUsage = [
  { day: 'Mon', text: 145, audio: 82, facial: 61 },
  { day: 'Tue', text: 168, audio: 95, facial: 74 },
  { day: 'Wed', text: 132, audio: 71, facial: 55 },
  { day: 'Thu', text: 189, audio: 108, facial: 88 },
  { day: 'Fri', text: 203, audio: 121, facial: 96 },
];
const dbGrowth = [
  { time: '00:00', size: 1.2 }, { time: '08:00', size: 1.6 }, { time: '12:00', size: 2.1 }, { time: '16:00', size: 2.4 }, { time: '20:00', size: 2.7 },
];
const StatCard = ({ label, value, icon: Icon, color, change }: any) => (
  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-4">
    <div className="flex items-start justify-between mb-3">
      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      {change && <div className="flex items-center gap-1 text-xs text-emerald"><ArrowUp className="w-3 h-3" />{change}%</div>}
    </div>
    <p className="text-2xl font-display font-bold" style={{ color }}>{value}</p>
    <p className="text-xs text-text-muted mt-0.5">{label}</p>
  </motion.div>
);
const CT = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-lg p-2.5 text-xs">
      <p className="text-text-muted mb-1">{label}</p>
      {payload.map((p: any) => <p key={p.name} style={{ color: p.color }}>{p.name}: <span className="font-mono">{p.value}</span></p>)}
    </div>
  );
};
export default function AdminDashboard() {
  const { data: stats } = useQuery({ queryKey: ['admin-stats'], queryFn: () => adminAPI.stats().then(r => r.data), refetchInterval: 30000 });
  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5"><Shield className="w-5 h-5 text-accent" /><h1 className="font-display text-lg font-bold text-text-primary">Admin Dashboard</h1></div>
        <div className="flex items-center gap-3">
          {['Backend','AI Engine','MongoDB','Atlas Sync'].map(s => (
            <div key={s} className="flex items-center gap-1.5 text-xs text-text-muted"><div className="w-1.5 h-1.5 rounded-full bg-emerald animate-pulse" />{s}</div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <StatCard label="Total Users" value={stats?.totalUsers||112} icon={Users} color="#00d4ff" change={8.4} />
        <StatCard label="AI Analyses Today" value={stats?.analysesToday||347} icon={Brain} color="#7c3aed" change={12.1} />
        <StatCard label="Active Alerts" value={stats?.activeAlerts||3} icon={Bell} color="#f59e0b" />
        <StatCard label="DB Size" value={`${stats?.dbSizeMB||2.9} MB`} icon={Database} color="#10b981" change={5.3} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="glass rounded-xl p-4">
          <h2 className="text-sm font-display font-semibold text-text-primary mb-3">User Growth</h2>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={userGrowth}>
              <defs><linearGradient id="ug" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#00d4ff" stopOpacity={0.25}/><stop offset="95%" stopColor="#00d4ff" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
              <XAxis dataKey="month" tick={{ fill: '#4a5568', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#4a5568', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CT />} />
              <Area type="monotone" dataKey="users" stroke="#00d4ff" fill="url(#ug)" strokeWidth={2} dot={{ fill: '#00d4ff', r: 3 }} name="Users" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="glass rounded-xl p-4">
          <h2 className="text-sm font-display font-semibold text-text-primary mb-3">AI Endpoint Usage (Weekly)</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={apiUsage}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
              <XAxis dataKey="day" tick={{ fill: '#4a5568', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#4a5568', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CT />} />
              <Bar dataKey="text" fill="#f59e0b" radius={[2,2,0,0]} opacity={0.8} name="Text" />
              <Bar dataKey="audio" fill="#ec4899" radius={[2,2,0,0]} opacity={0.8} name="Audio" />
              <Bar dataKey="facial" fill="#10b981" radius={[2,2,0,0]} opacity={0.8} name="Facial" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="glass rounded-xl p-4">
          <h2 className="text-sm font-display font-semibold text-text-primary mb-3 flex items-center gap-2"><Database className="w-4 h-4 text-emerald"/>DB Growth (24h)</h2>
          <ResponsiveContainer width="100%" height={130}>
            <LineChart data={dbGrowth}>
              <XAxis dataKey="time" tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#4a5568', fontSize: 10 }} axisLine={false} tickLine={false} unit="MB" />
              <Tooltip content={<CT />} />
              <Line type="monotone" dataKey="size" stroke="#10b981" strokeWidth={2} dot={false} name="Size" />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="glass rounded-xl p-4">
          <h2 className="text-sm font-display font-semibold text-text-primary mb-3 flex items-center gap-2"><Activity className="w-4 h-4 text-accent"/>System Resources</h2>
          <div className="space-y-3">
            {[{ label:'CPU', val:34, color:'#00d4ff' },{ label:'RAM', val:68, color:'#7c3aed' },{ label:'GPU', val:45, color:'#10b981' },{ label:'Disk', val:22, color:'#f59e0b' }].map(r => (
              <div key={r.label} className="flex items-center gap-2 text-xs">
                <span className="text-text-muted w-8">{r.label}</span>
                <div className="flex-1 h-1.5 bg-border rounded-full"><div className="h-full rounded-full" style={{ width:`${r.val}%`, background:r.color }} /></div>
                <span className="font-mono w-8 text-right" style={{ color:r.color }}>{r.val}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
