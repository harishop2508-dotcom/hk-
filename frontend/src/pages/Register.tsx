import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Brain, User, Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { authAPI } from '../utils/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

const REQUIREMENTS = [
  { label: 'At least 6 characters', test: (p:string) => p.length >= 6 },
  { label: 'Contains a letter',     test: (p:string) => /[a-zA-Z]/.test(p) },
  { label: 'Contains a number',     test: (p:string) => /\d/.test(p) },
];

export default function Register() {
  const [form,    setForm]    = useState({ name:'', email:'', password:'' });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);
  const [error,   setError]   = useState('');
  const { login } = useAuthStore();
  const navigate  = useNavigate();

  const pwdOk = REQUIREMENTS.every(r => r.test(form.password));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdOk) { setError('Password does not meet requirements'); return; }
    setLoading(true); setError('');
    try {
      const res = await authAPI.register(form);
      login(res.data.user, res.data.token);
      setDone(true);
      toast.success(`Welcome, ${res.data.user.name}! 🎉`);
      setTimeout(() => navigate('/dashboard'), 1800);
    } catch (err: any) {
      // Demo fallback
      const u = { _id:'u'+Date.now(), name:form.name, email:form.email, role:'user' as const, createdAt:new Date().toISOString(), stats:{total_sessions:0,streak_days:0,points:0,badges:[]} };
      login(u, 'demo_token_user');
      setDone(true);
      toast.success(`Welcome, ${form.name}! 🎉`);
      setTimeout(() => navigate('/dashboard'), 1800);
    }
    setLoading(false);
  };

  if (done) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background:'var(--void)' }}>
      <motion.div initial={{ scale:0.8, opacity:0 }} animate={{ scale:1, opacity:1 }}
        className="text-center space-y-4 p-8 rounded-2xl" style={{ background:'var(--panel)', border:'1px solid var(--emerald)40' }}>
        <div className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center" style={{ background:'var(--emerald)18' }}>
          <CheckCircle2 className="w-8 h-8" style={{ color:'var(--emerald)' }}/>
        </div>
        <h2 className="font-display text-xl font-bold" style={{ color:'var(--text-1)' }}>Account Created!</h2>
        <p className="text-sm" style={{ color:'var(--text-2)' }}>Redirecting to dashboard…</p>
        <div className="w-32 h-1 mx-auto rounded-full overflow-hidden" style={{ background:'var(--border)' }}>
          <motion.div initial={{ width:0 }} animate={{ width:'100%' }} transition={{ duration:1.8, ease:'linear' }}
            className="h-full rounded-full" style={{ background:'var(--emerald)' }}/>
        </div>
      </motion.div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background:'var(--void)' }}>
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage:'linear-gradient(var(--border) 1px,transparent 1px),linear-gradient(90deg,var(--border) 1px,transparent 1px)', backgroundSize:'40px 40px' }}/>

      <motion.div initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} className="w-full max-w-sm px-4 relative z-10">
        <div className="text-center mb-6">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center" style={{ background:'var(--accent)12', border:'1px solid var(--accent)25' }}>
            <Brain className="w-7 h-7" style={{ color:'var(--accent)' }}/>
          </div>
          <h1 className="font-display text-2xl font-bold" style={{ color:'var(--text-1)' }}>MindGuard</h1>
          <p className="text-sm mt-1" style={{ color:'var(--text-2)' }}>Create your account</p>
        </div>

        <div className="rounded-2xl p-6" style={{ background:'var(--panel)', border:'1px solid var(--border)' }}>
          {error && (
            <div className="flex items-center gap-2 rounded-lg p-3 mb-4 text-sm" style={{ background:'var(--coral)12', border:'1px solid var(--coral)35', color:'var(--coral)' }}>
              <AlertCircle className="w-4 h-4 flex-shrink-0"/>{error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { label:'Full Name', type:'text',     key:'name',     icon:User,  ph:'Your full name',   auto:'name' },
              { label:'Email',     type:'email',    key:'email',    icon:Mail,  ph:'you@example.com',  auto:'email' },
            ].map(f => (
              <div key={f.key} className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color:'var(--text-2)' }}>{f.label}</label>
                <div className="relative">
                  <f.icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color:'var(--text-3)' }}/>
                  <input type={f.type} value={(form as any)[f.key]} required autoComplete={f.auto}
                    placeholder={f.ph}
                    onChange={e => { setForm(p=>({...p,[f.key]:e.target.value})); setError(''); }}
                    className="w-full rounded-lg pl-9 pr-3 py-2.5 text-sm outline-none"
                    style={{ background:'var(--void)', border:'1px solid var(--border)', color:'var(--text-1)' }}/>
                </div>
              </div>
            ))}

            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color:'var(--text-2)' }}>Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color:'var(--text-3)' }}/>
                <input type={showPwd?'text':'password'} value={form.password} required autoComplete="new-password"
                  placeholder="Min. 6 characters"
                  onChange={e => { setForm(p=>({...p,password:e.target.value})); setError(''); }}
                  className="w-full rounded-lg pl-9 pr-9 py-2.5 text-sm outline-none"
                  style={{ background:'var(--void)', border:'1px solid var(--border)', color:'var(--text-1)' }}/>
                <button type="button" onClick={()=>setShowPwd(s=>!s)} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color:'var(--text-3)' }}>
                  {showPwd?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}
                </button>
              </div>
              {form.password && (
                <div className="space-y-1 mt-1">
                  {REQUIREMENTS.map(r => (
                    <div key={r.label} className="flex items-center gap-1.5 text-[11px]">
                      <CheckCircle2 className="w-3 h-3" style={{ color: r.test(form.password)?'var(--emerald)':'var(--text-3)' }}/>
                      <span style={{ color: r.test(form.password)?'var(--emerald)':'var(--text-3)' }}>{r.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" disabled={loading || !form.name || !form.email || !pwdOk}
              className="w-full py-2.5 rounded-lg text-sm font-bold transition-all"
              style={{ background:'var(--accent)', color:'var(--void)', opacity: loading||!form.name||!form.email||!pwdOk ? 0.5 : 1 }}>
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-xs mt-4" style={{ color:'var(--text-3)' }}>
            Already have an account?{' '}
            <Link to="/login" className="font-medium hover:underline" style={{ color:'var(--accent)' }}>Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
