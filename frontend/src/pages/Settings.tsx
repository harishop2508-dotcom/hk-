import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Palette, Bell, Lock, User, Shield, Save, CheckCircle2 } from 'lucide-react';
import { useThemeStore, THEMES } from '../store/themeStore';
import { useAuthStore } from '../store/authStore';
import { useUserDB } from '../store/mockDB';
import toast from 'react-hot-toast';

type Tab = 'appearance' | 'account' | 'privacy';

export default function Settings() {
  const { themeId, setTheme }     = useThemeStore();
  const { user, updateUser, logout } = useAuthStore();
  const { setDB }                 = useUserDB();
  const [tab,     setTab]     = useState<Tab>('appearance');
  const [name,    setName]    = useState(user?.name || '');
  const [saving,  setSaving]  = useState(false);
  const [notify,  setNotify]  = useState({ email: true, push: false, weekly: true });

  const saveProfile = async () => {
    setSaving(true);
    await new Promise(r => setTimeout(r, 600));
    updateUser({ name });
    setSaving(false);
    toast.success('Profile saved!');
  };

  const clearData = () => {
    if (!confirm('Clear all your local data? This cannot be undone.')) return;
    setDB(prev => ({
      ...prev,
      emotionAnalysis:[],moods:[],assessments:[],chats:[],alerts:[],
      sessionCount:0,points:0,streak:0,badges:[],
    }));
    toast.success('All local data cleared');
  };

  const TABS: { id:Tab; label:string; icon:React.ElementType }[] = [
    { id:'appearance', label:'Appearance', icon:Palette },
    { id:'account',    label:'Account',    icon:User },
    { id:'privacy',    label:'Privacy',    icon:Shield },
  ];

  return (
    <div className="p-6 min-h-full" style={{ background:'var(--void)' }}>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background:'var(--text-2)18', border:'1px solid var(--border)' }}>
          <SettingsIcon className="w-5 h-5" style={{ color:'var(--text-2)' }}/>
        </div>
        <div>
          <h1 className="font-display text-lg font-bold" style={{ color:'var(--text-1)' }}>Settings</h1>
          <p className="text-xs" style={{ color:'var(--text-2)' }}>Preferences, account and privacy</p>
        </div>
      </div>

      <div className="flex gap-5">
        {/* Tabs */}
        <div className="w-40 flex-shrink-0 space-y-1">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-all"
              style={{
                background: tab===t.id ? 'var(--accent)12' : 'transparent',
                border:     tab===t.id ? '1px solid var(--accent)30' : '1px solid transparent',
                color:      tab===t.id ? 'var(--accent)' : 'var(--text-2)',
              }}>
              <t.icon className="w-4 h-4 flex-shrink-0"/>
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 space-y-4">

          {/* ─ Appearance ─ */}
          {tab === 'appearance' && (
            <motion.div initial={{ opacity:0, x:8 }} animate={{ opacity:1, x:0 }} className="space-y-4">
              <div className="rounded-xl p-5" style={{ background:'var(--panel)', border:'1px solid var(--border)' }}>
                <h3 className="text-sm font-semibold mb-4" style={{ color:'var(--text-1)' }}>🎨 Colour Theme</h3>
                <div className="grid grid-cols-3 gap-3">
                  {THEMES.map(theme => (
                    <button key={theme.id} onClick={() => setTheme(theme.id)}
                      className="p-4 rounded-xl text-left transition-all group"
                      style={{
                        background: `linear-gradient(135deg, ${theme.preview.bg}, ${theme.preview.panel})`,
                        border: `2px solid ${themeId===theme.id ? theme.preview.accent : theme.preview.panel+'80'}`,
                      }}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-6 h-6 rounded-full" style={{ background: theme.preview.accent }}/>
                        {themeId === theme.id && <CheckCircle2 className="w-4 h-4" style={{ color: theme.preview.accent }}/>}
                      </div>
                      <p className="text-xs font-semibold" style={{ color: theme.preview.accent }}>{theme.name}</p>
                      <div className="flex gap-1 mt-2">
                        {[theme.preview.bg, theme.preview.panel, theme.preview.accent].map((c,i)=>(
                          <div key={i} className="w-4 h-2 rounded-sm" style={{ background:c }}/>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl p-5" style={{ background:'var(--panel)', border:'1px solid var(--border)' }}>
                <h3 className="text-sm font-semibold mb-4" style={{ color:'var(--text-1)' }}>🔔 Notifications</h3>
                {[
                  { key:'email',  label:'Email alerts', desc:'Receive crisis alerts via email' },
                  { key:'push',   label:'Push notifications', desc:'Browser notifications' },
                  { key:'weekly', label:'Weekly report', desc:'AI-generated weekly summary' },
                ].map(({ key, label, desc }) => (
                  <div key={key} className="flex items-center justify-between py-3" style={{ borderBottom:'1px solid var(--border)' }}>
                    <div>
                      <p className="text-sm font-medium" style={{ color:'var(--text-1)' }}>{label}</p>
                      <p className="text-xs" style={{ color:'var(--text-3)' }}>{desc}</p>
                    </div>
                    <button onClick={() => setNotify(n => ({...n, [key]: !n[key as keyof typeof n]}))}
                      className="w-11 h-6 rounded-full transition-all relative flex-shrink-0"
                      style={{ background: (notify as any)[key] ? 'var(--accent)' : 'var(--border)' }}>
                      <motion.div animate={{ x: (notify as any)[key] ? 22 : 2 }}
                        className="absolute top-1 w-4 h-4 rounded-full bg-white shadow"
                        transition={{ type:'spring', stiffness:500, damping:40 }}/>
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ─ Account ─ */}
          {tab === 'account' && (
            <motion.div initial={{ opacity:0, x:8 }} animate={{ opacity:1, x:0 }} className="space-y-4">
              <div className="rounded-xl p-5" style={{ background:'var(--panel)', border:'1px solid var(--border)' }}>
                <h3 className="text-sm font-semibold mb-4" style={{ color:'var(--text-1)' }}>Profile Information</h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color:'var(--text-2)' }}>Display Name</label>
                    <input value={name} onChange={e => setName(e.target.value)}
                      className="w-full rounded-lg px-3 py-2.5 text-sm outline-none"
                      style={{ background:'var(--void)', border:'1px solid var(--border)', color:'var(--text-1)' }}/>
                  </div>
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color:'var(--text-2)' }}>Email</label>
                    <input value={user?.email || ''} disabled
                      className="w-full rounded-lg px-3 py-2.5 text-sm"
                      style={{ background:'var(--void)', border:'1px solid var(--border)', color:'var(--text-3)', opacity:0.6 }}/>
                  </div>
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color:'var(--text-2)' }}>Role</label>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize"
                      style={{ background:user?.role==='admin'?'var(--coral)18':'var(--emerald)18', border:`1px solid ${user?.role==='admin'?'var(--coral)':'var(--emerald)'}35`, color:user?.role==='admin'?'var(--coral)':'var(--emerald)' }}>
                      {user?.role === 'admin' ? <Shield className="w-3 h-3"/> : <User className="w-3 h-3"/>}
                      {user?.role}
                    </div>
                  </div>
                  <button onClick={saveProfile} disabled={saving}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                    style={{ background:'var(--accent)', color:'var(--void)', opacity: saving?0.6:1 }}>
                    {saving ? <><CheckCircle2 className="w-4 h-4"/>Saved!</> : <><Save className="w-4 h-4"/>Save Changes</>}
                  </button>
                </div>
              </div>

              <div className="rounded-xl p-5" style={{ background:'var(--panel)', border:'1px solid var(--coral)20' }}>
                <h3 className="text-sm font-semibold mb-1" style={{ color:'var(--coral)' }}>Danger Zone</h3>
                <p className="text-xs mb-3" style={{ color:'var(--text-3)' }}>These actions cannot be undone.</p>
                <button onClick={() => { logout(); }} className="px-4 py-2 rounded-lg text-sm font-semibold mr-2" style={{ background:'var(--amber)15', border:'1px solid var(--amber)30', color:'var(--amber)' }}>
                  Sign Out
                </button>
              </div>
            </motion.div>
          )}

          {/* ─ Privacy ─ */}
          {tab === 'privacy' && (
            <motion.div initial={{ opacity:0, x:8 }} animate={{ opacity:1, x:0 }} className="space-y-4">
              <div className="rounded-xl p-5" style={{ background:'var(--panel)', border:'1px solid var(--border)' }}>
                <h3 className="text-sm font-semibold mb-2" style={{ color:'var(--text-1)' }}>Data & Privacy</h3>
                <p className="text-xs mb-4 leading-relaxed" style={{ color:'var(--text-2)' }}>
                  MindGuard AI stores your data locally in your browser and optionally syncs to MongoDB Atlas. All AI analysis uses Claude API — your data is not stored by Anthropic for training purposes.
                </p>
                <div className="space-y-2">
                  {[
                    '✅ Local-first storage — works offline',
                    '✅ Optional cloud sync to MongoDB Atlas',
                    '✅ Claude API — no training data retention',
                    '✅ face-api.js — runs 100% in your browser',
                    '✅ No ads, no data selling',
                  ].map((item, i) => (
                    <p key={i} className="text-xs" style={{ color:'var(--text-2)' }}>{item}</p>
                  ))}
                </div>
              </div>
              <div className="rounded-xl p-5" style={{ background:'var(--panel)', border:'1px solid var(--coral)20' }}>
                <h3 className="text-sm font-semibold mb-2" style={{ color:'var(--coral)' }}>Clear Data</h3>
                <p className="text-xs mb-3" style={{ color:'var(--text-3)' }}>Delete all locally stored analyses, moods, chats and reports.</p>
                <button onClick={clearData} className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background:'var(--coral)15', border:'1px solid var(--coral)30', color:'var(--coral)' }}>
                  Clear All Data
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
