import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, Shield, User, Trash2, ToggleLeft, ToggleRight, Eye } from 'lucide-react';

const MOCK_USERS = [
  {_id:'1',name:'Admin User',  email:'admin@demo.com',role:'admin',isActive:true, createdAt:'2025-01-15', stats:{total_sessions:148,streak_days:22,points:1240}},
  {_id:'2',name:'Demo User',   email:'user@demo.com', role:'user', isActive:true, createdAt:'2025-02-01', stats:{total_sessions:48,streak_days:7,points:340}},
  {_id:'3',name:'Alice Johnson',email:'alice@demo.com',role:'user', isActive:true, createdAt:'2025-02-12', stats:{total_sessions:32,streak_days:3,points:210}},
  {_id:'4',name:'Bob Smith',   email:'bob@demo.com',  role:'user', isActive:false,createdAt:'2025-03-01', stats:{total_sessions:8,streak_days:0,points:45}},
  {_id:'5',name:'Carol Davis', email:'carol@demo.com',role:'user', isActive:true, createdAt:'2025-03-10', stats:{total_sessions:61,streak_days:14,points:520}},
  {_id:'6',name:'David Wilson',email:'david@demo.com',role:'user', isActive:true, createdAt:'2025-03-15', stats:{total_sessions:19,streak_days:5,points:180}},
];

export default function AdminUsers() {
  const [users, setUsers] = useState(MOCK_USERS);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);

  const filtered = users.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));

  const toggle = (id: string) => setUsers(us => us.map(u => u._id===id?{...u,isActive:!u.isActive}:u));
  const remove = (id: string) => setUsers(us => us.filter(u=>u._id!==id));

  return (
    <div className="p-6 min-h-full space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center">
            <Users className="w-5 h-5 text-accent"/>
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-text-primary">User Management</h1>
            <p className="text-xs text-text-muted">{users.length} registered · {users.filter(u=>u.isActive).length} active</p>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted"/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search users..."
            className="bg-panel border border-border rounded-lg pl-8 pr-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/40 w-52"/>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          {l:'Total Users',  v:users.length,                              c:'#00d4ff'},
          {l:'Active',       v:users.filter(u=>u.isActive).length,        c:'#10b981'},
          {l:'Admins',       v:users.filter(u=>u.role==='admin').length,  c:'#f59e0b'},
          {l:'Inactive',     v:users.filter(u=>!u.isActive).length,       c:'#ef4444'},
        ].map(s=>(
          <div key={s.l} className="glass rounded-xl p-3 text-center">
            <p className="text-xs text-text-muted">{s.l}</p>
            <p className="text-xl font-display font-bold mt-0.5" style={{color:s.c}}>{s.v}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="grid grid-cols-12 gap-3 px-4 py-2 border-b border-border text-[10px] text-text-muted font-semibold uppercase tracking-wider">
          <div className="col-span-3">User</div><div className="col-span-2">Role</div>
          <div className="col-span-2">Sessions</div><div className="col-span-2">Points</div>
          <div className="col-span-1">Status</div><div className="col-span-2 text-right">Actions</div>
        </div>
        {filtered.map((u,i)=>(
          <motion.div key={u._id} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}}
            className="grid grid-cols-12 gap-3 px-4 py-3 border-b border-border/50 items-center hover:bg-white/2 transition-colors">
            <div className="col-span-3 flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-bold text-accent">{u.name[0]}</span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-text-primary truncate">{u.name}</p>
                <p className="text-[10px] text-text-muted truncate">{u.email}</p>
              </div>
            </div>
            <div className="col-span-2">
              <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${u.role==='admin'?'bg-coral/10 border-coral/30 text-coral':'bg-border/50 border-border text-text-muted'}`}>
                {u.role==='admin'?'Admin':'User'}
              </span>
            </div>
            <div className="col-span-2 text-xs font-mono text-text-secondary">{u.stats.total_sessions}</div>
            <div className="col-span-2 text-xs font-mono text-amber">{u.stats.points}</div>
            <div className="col-span-1">
              <div className={`w-2 h-2 rounded-full ${u.isActive?'bg-emerald':'bg-coral'}`}/>
            </div>
            <div className="col-span-2 flex items-center justify-end gap-1.5">
              <button onClick={()=>setSelected(u)} className="p-1.5 rounded hover:bg-white/5 text-text-muted hover:text-text-secondary transition-colors" title="View">
                <Eye className="w-3.5 h-3.5"/>
              </button>
              <button onClick={()=>toggle(u._id)} className="p-1.5 rounded hover:bg-white/5 text-text-muted hover:text-text-secondary transition-colors" title={u.isActive?'Deactivate':'Activate'}>
                {u.isActive ? <ToggleRight className="w-3.5 h-3.5 text-emerald"/> : <ToggleLeft className="w-3.5 h-3.5"/>}
              </button>
              <button onClick={()=>remove(u._id)} className="p-1.5 rounded hover:bg-coral/10 text-text-muted hover:text-coral transition-colors" title="Delete">
                <Trash2 className="w-3.5 h-3.5"/>
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="glass rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-display font-semibold text-text-primary">User Detail: {selected.name}</h3>
            <button onClick={()=>setSelected(null)} className="text-text-muted hover:text-text-secondary text-xs">✕ Close</button>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {[
              {l:'Email',    v:selected.email},
              {l:'Role',     v:selected.role},
              {l:'Sessions', v:selected.stats.total_sessions},
              {l:'Points',   v:selected.stats.points},
              {l:'Streak',   v:`${selected.stats.streak_days} days`},
              {l:'Status',   v:selected.isActive?'Active':'Inactive'},
              {l:'Joined',   v:selected.createdAt},
              {l:'Login Logs',v:'View in Logs tab'},
            ].map(f=>(
              <div key={f.l} className="bg-void/50 rounded-lg p-2.5 border border-border">
                <p className="text-[10px] text-text-muted">{f.l}</p>
                <p className="text-xs text-text-secondary font-medium mt-0.5">{String(f.v)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
