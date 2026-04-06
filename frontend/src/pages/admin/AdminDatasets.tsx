import React from 'react';
import { motion } from 'framer-motion';
import { Database, Cloud, Download, RefreshCw, CheckCircle2 } from 'lucide-react';

const COLLECTIONS = [
  {name:'users',            records:142, size:'0.31 MB', synced:true,  growth:'+8 this week'},
  {name:'emotion_analyses', records:2847,size:'14.2 MB', synced:true,  growth:'+419 today'},
  {name:'chat_messages',    records:9341,size:'18.7 MB', synced:true,  growth:'+63 today'},
  {name:'assessments',      records:486, size:'1.5 MB',  synced:true,  growth:'+12 this week'},
  {name:'mood_entries',     records:3521,size:'3.5 MB',  synced:false, growth:'+28 today'},
  {name:'alerts',           records:218, size:'0.44 MB', synced:true,  growth:'+6 today'},
  {name:'login_logs',       records:5820,size:'5.8 MB',  synced:true,  growth:'+38 today'},
  {name:'reports',          records:67,  size:'2.1 MB',  synced:true,  growth:'+3 this week'},
];

export default function AdminDatasets() {
  const total = COLLECTIONS.reduce((a,c)=>a+c.records,0);

  return (
    <div className="p-6 min-h-full space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-pulse/10 border border-pulse/20 flex items-center justify-center">
            <Database className="w-5 h-5 text-pulse"/>
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-text-primary">Dataset Management</h1>
            <p className="text-xs text-text-muted">{total.toLocaleString()} total records across {COLLECTIONS.length} collections</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-emerald/10 border border-emerald/30 text-emerald rounded-lg hover:bg-emerald/20 transition-all">
            <Cloud className="w-3.5 h-3.5"/>Sync to Atlas
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-border text-text-muted rounded-lg hover:border-accent/30 hover:text-text-secondary transition-all">
            <Download className="w-3.5 h-3.5"/>Export All
          </button>
        </div>
      </div>

      {/* DB Status */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass rounded-xl p-4">
          <p className="text-xs text-text-muted mb-1">Local MongoDB</p>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald animate-pulse"/>
            <span className="text-sm font-semibold text-emerald">Online</span>
          </div>
          <p className="text-xs text-text-muted mt-1">46.5 MB total · port 27017</p>
        </div>
        <div className="glass rounded-xl p-4">
          <p className="text-xs text-text-muted mb-1">MongoDB Atlas</p>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald"/>
            <span className="text-sm font-semibold text-emerald">Synced</span>
          </div>
          <p className="text-xs text-text-muted mt-1">Last sync: 2 min ago</p>
        </div>
        <div className="glass rounded-xl p-4">
          <p className="text-xs text-text-muted mb-1">Total Records</p>
          <p className="text-2xl font-display font-bold text-accent">{total.toLocaleString()}</p>
          <p className="text-xs text-text-muted mt-0.5">+556 this week</p>
        </div>
      </div>

      {/* Collections table */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="grid grid-cols-12 gap-3 px-4 py-2 border-b border-border text-[10px] text-text-muted font-semibold uppercase tracking-wider">
          <div className="col-span-3">Collection</div><div className="col-span-2">Records</div>
          <div className="col-span-2">Size</div><div className="col-span-3">Growth</div>
          <div className="col-span-1">Sync</div><div className="col-span-1">Export</div>
        </div>
        {COLLECTIONS.map((col,i)=>(
          <motion.div key={col.name} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}}
            className="grid grid-cols-12 gap-3 px-4 py-3 border-b border-border/50 items-center hover:bg-white/2 transition-colors">
            <div className="col-span-3 font-mono text-xs text-accent">{col.name}</div>
            <div className="col-span-2 text-xs font-mono text-text-primary">{col.records.toLocaleString()}</div>
            <div className="col-span-2 text-xs text-text-muted">{col.size}</div>
            <div className="col-span-3 text-xs text-emerald">{col.growth}</div>
            <div className="col-span-1">
              {col.synced
                ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald"/>
                : <RefreshCw className="w-3.5 h-3.5 text-amber animate-spin"/>}
            </div>
            <div className="col-span-1">
              <button className="text-text-muted hover:text-accent transition-colors"><Download className="w-3.5 h-3.5"/></button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
