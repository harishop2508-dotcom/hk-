import React, { useState, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Mail, Lock, Eye, EyeOff, AlertCircle,
  Zap, ArrowLeft, CheckCircle2, KeyRound, RefreshCw
} from 'lucide-react';
import { authAPI } from '../utils/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

/* ── Demo user registry ────────────────────────────────────────── */
const DEMO: Record<string, any> = {
  'admin@demo.com': { _id:'admin001', name:'Admin User',  email:'admin@demo.com', role:'admin', createdAt: new Date().toISOString() },
  'user@demo.com':  { _id:'user001',  name:'Demo User',   email:'user@demo.com',  role:'user',  createdAt: new Date().toISOString(), stats:{ total_sessions:0, streak_days:0, points:0, badges:[] } },
};

type View = 'login' | 'forgot' | 'otp' | 'reset';

/* ══════════════════════════════════════════════════════════════════
   OTP INPUT — one digit per box, auto-advance, backspace-retreat
══════════════════════════════════════════════════════════════════ */
function OTPInput({
  length = 6,
  value,
  onChange,
  disabled,
}: {
  length?: number;
  value: string[];
  onChange: (val: string[]) => void;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const focus = (i: number) => refs.current[i]?.focus();
  const selectAll = (i: number) => refs.current[i]?.select();

  const handleChange = (i: number, raw: string) => {
    // Allow only digits
    const digit = raw.replace(/\D/g, '').slice(-1);
    const next = [...value];
    next[i] = digit;
    onChange(next);
    if (digit && i < length - 1) {
      focus(i + 1);
      setTimeout(() => selectAll(i + 1), 0);
    }
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (value[i]) {
        const next = [...value]; next[i] = ''; onChange(next);
      } else if (i > 0) {
        const next = [...value]; next[i - 1] = ''; onChange(next);
        focus(i - 1);
      }
    } else if (e.key === 'ArrowLeft' && i > 0) {
      focus(i - 1);
    } else if (e.key === 'ArrowRight' && i < length - 1) {
      focus(i + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    const next = Array(length).fill('');
    pasted.split('').forEach((c, idx) => { next[idx] = c; });
    onChange(next);
    focus(Math.min(pasted.length, length - 1));
  };

  return (
    <div className="flex gap-2.5 justify-center">
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={el => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          pattern="\d*"
          maxLength={1}
          value={value[i] || ''}
          disabled={disabled}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          onFocus={() => selectAll(i)}
          className="w-11 h-12 text-center text-lg font-mono font-bold rounded-xl outline-none transition-all select-none"
          style={{
            background: value[i] ? 'color-mix(in srgb, var(--accent) 12%, var(--void))' : 'var(--void)',
            border: `2px solid ${value[i] ? 'var(--accent)' : 'var(--border)'}`,
            color: 'var(--text-1)',
            caretColor: 'transparent',
          }}
        />
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   MAIN LOGIN PAGE
══════════════════════════════════════════════════════════════════ */
export default function Login() {
  const [view,     setView]     = useState<View>('login');
  const [form,     setForm]     = useState({ email: '', password: '' });
  const [fpEmail,  setFpEmail]  = useState('');
  const [otp,      setOtp]      = useState<string[]>(Array(6).fill(''));
  const [sentOtp,  setSentOtp]  = useState('');
  const [newPwd,   setNewPwd]   = useState({ password: '', confirm: '' });
  const [showPwd,  setShowPwd]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [otpTimer, setOtpTimer] = useState(0);
  const timerRef   = useRef<any>(null);
  const { login }  = useAuthStore();
  const navigate   = useNavigate();

  /* ── Helpers ─────────────────────────────────────────────────── */
  const clearError = () => setError('');

  const startTimer = () => {
    setOtpTimer(60);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setOtpTimer(t => { if (t <= 1) { clearInterval(timerRef.current); return 0; } return t - 1; });
    }, 1000);
  };

  /* ── LOGIN ───────────────────────────────────────────────────── */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); clearError(); setLoading(true);
    try {
      const res = await authAPI.login(form);
      login(res.data.user, res.data.token);
      toast.success(`Welcome back, ${res.data.user.name}!`);
      navigate(res.data.user.role === 'admin' ? '/admin' : '/dashboard');
      return;
    } catch {}
    // Demo fallback
    const demo = DEMO[form.email.toLowerCase()];
    if (demo && form.password === 'password123') {
      login({ ...demo }, 'demo_token_' + demo.role);
      toast.success(`Welcome, ${demo.name}!`);
      navigate(demo.role === 'admin' ? '/admin' : '/dashboard');
    } else if (form.password === 'password123' && form.email.includes('@')) {
      const u = { _id: 'u' + Date.now(), name: form.email.split('@')[0], email: form.email, role: 'user' as const, createdAt: new Date().toISOString(), stats: { total_sessions: 0, streak_days: 0, points: 0, badges: [] } };
      login(u, 'demo_token_user');
      toast.success(`Welcome, ${u.name}!`);
      navigate('/dashboard');
    } else {
      setError('Invalid credentials. Use demo accounts or any email + password123');
    }
    setLoading(false);
  };

  /* ── SEND OTP (no email — shows code on-screen for demo) ─────── */
  const handleSendOtp = async () => {
    if (!fpEmail.includes('@')) { setError('Enter a valid email address'); return; }
    clearError(); setLoading(true);
    await new Promise(r => setTimeout(r, 800)); // simulate API call
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setSentOtp(code);
    setOtp(Array(6).fill(''));
    setLoading(false);
    setView('otp');
    startTimer();
    // Show code prominently (demo mode — no email in frontend-only app)
    toast.success(`Demo OTP: ${code}`, { duration: 30000, icon: '🔑' });
  };

  /* ── VERIFY OTP ──────────────────────────────────────────────── */
  const handleVerifyOtp = () => {
    clearError();
    const entered = otp.join('');
    if (entered.length < 6) { setError('Please enter all 6 digits'); return; }
    if (entered === sentOtp) { setView('reset'); }
    else { setError('Incorrect OTP. Check the code shown on screen.'); }
  };

  /* ── RESEND OTP ──────────────────────────────────────────────── */
  const handleResend = async () => {
    clearError(); setLoading(true);
    await new Promise(r => setTimeout(r, 600));
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setSentOtp(code);
    setOtp(Array(6).fill(''));
    setLoading(false);
    startTimer();
    toast.success(`New Demo OTP: ${code}`, { duration: 30000, icon: '🔑' });
  };

  /* ── RESET PASSWORD ─────────────────────────────────────────── */
  const handleReset = async () => {
    clearError();
    if (newPwd.password.length < 6)         { setError('Minimum 6 characters'); return; }
    if (newPwd.password !== newPwd.confirm)  { setError('Passwords do not match'); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    setLoading(false);
    toast.success('Password updated! Sign in with your new password.');
    setView('login'); setSentOtp(''); setOtp(Array(6).fill(''));
  };

  /* ── Shared input style ─────────────────────────────────────── */
  const inputClass = "w-full rounded-lg pl-9 pr-3 py-2.5 text-sm outline-none transition-colors";
  const inputStyle = { background: 'var(--void)', border: '1px solid var(--border)', color: 'var(--text-1)' };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: 'var(--void)' }}>
      {/* Background grid */}
      <div className="absolute inset-0 opacity-25" style={{ backgroundImage: 'linear-gradient(var(--border) 1px,transparent 1px),linear-gradient(90deg,var(--border) 1px,transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full blur-3xl animate-float" style={{ background: 'var(--accent)06' }} />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full blur-3xl" style={{ background: 'var(--pulse)05', animationDelay: '3s' }} />

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}
        className="relative z-10 w-full max-w-sm px-4">

        {/* Logo */}
        <div className="text-center mb-7">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center relative"
            style={{ background: 'var(--accent)12', border: '1px solid var(--accent)25' }}>
            <Brain className="w-8 h-8" style={{ color: 'var(--accent)' }} />
            <div className="absolute inset-0 rounded-2xl border animate-ping" style={{ borderColor: 'var(--accent)18', opacity: 0.5 }} />
          </div>
          <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--text-1)' }}>MindGuard</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-2)' }}>AI Mental Health Monitor</p>
        </div>

        <div className="rounded-2xl p-6" style={{ background: 'var(--panel)', border: '1px solid var(--border)' }}>
          <AnimatePresence mode="wait">

            {/* ══ LOGIN ══ */}
            {view === 'login' && (
              <motion.div key="login" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}>
                <h2 className="font-display text-lg font-semibold mb-4" style={{ color: 'var(--text-1)' }}>Sign In</h2>

                {error && (
                  <div className="flex items-center gap-2 rounded-lg p-3 mb-4 text-sm"
                    style={{ background: 'var(--coral)12', border: '1px solid var(--coral)35', color: 'var(--coral)' }}>
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  {/* Email */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium" style={{ color: 'var(--text-2)' }}>Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-3)' }} />
                      <input type="email" value={form.email} onChange={e => { setForm(f => ({ ...f, email: e.target.value })); clearError(); }}
                        placeholder="you@example.com" required autoComplete="email"
                        className={inputClass} style={inputStyle} />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-medium" style={{ color: 'var(--text-2)' }}>Password</label>
                      <button type="button" onClick={() => { setView('forgot'); clearError(); }}
                        className="text-xs hover:underline" style={{ color: 'var(--accent)' }}>
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-3)' }} />
                      <input type={showPwd ? 'text' : 'password'} value={form.password}
                        onChange={e => { setForm(f => ({ ...f, password: e.target.value })); clearError(); }}
                        placeholder="Password" required autoComplete="current-password"
                        className={inputClass + ' pr-9'} style={inputStyle} />
                      <button type="button" onClick={() => setShowPwd(!showPwd)}
                        className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-3)' }}>
                        {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button type="submit" disabled={loading}
                    className="w-full py-2.5 rounded-lg text-sm font-semibold transition-all"
                    style={{ background: 'var(--accent)15', border: '1px solid var(--accent)40', color: 'var(--accent)', opacity: loading ? 0.5 : 1 }}>
                    {loading ? 'Signing in…' : 'Sign In'}
                  </button>
                </form>

                {/* Quick login */}
                <div className="mt-4 p-3 rounded-xl" style={{ background: 'var(--void)', border: '1px solid var(--border)' }}>
                  <p className="text-[10px] font-mono mb-2" style={{ color: 'var(--text-3)' }}>QUICK DEMO</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setForm({ email: 'admin@demo.com', password: 'password123' })}
                      className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
                      style={{ background: 'var(--coral)12', border: '1px solid var(--coral)30', color: 'var(--coral)' }}>
                      <Zap className="w-3 h-3" /> Admin
                    </button>
                    <button onClick={() => setForm({ email: 'user@demo.com', password: 'password123' })}
                      className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
                      style={{ background: 'var(--emerald)12', border: '1px solid var(--emerald)30', color: 'var(--emerald)' }}>
                      <Zap className="w-3 h-3" /> User
                    </button>
                  </div>
                  <p className="text-[10px] text-center mt-1.5" style={{ color: 'var(--text-3)' }}>
                    Password: <span className="font-mono" style={{ color: 'var(--accent)' }}>password123</span>
                  </p>
                </div>

                <p className="text-center text-xs mt-4" style={{ color: 'var(--text-3)' }}>
                  No account?{' '}
                  <Link to="/register" className="hover:underline font-medium" style={{ color: 'var(--accent)' }}>Create one</Link>
                </p>
              </motion.div>
            )}

            {/* ══ FORGOT PASSWORD ══ */}
            {view === 'forgot' && (
              <motion.div key="forgot" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                <button onClick={() => { setView('login'); clearError(); }}
                  className="flex items-center gap-1 text-xs mb-4 hover:underline" style={{ color: 'var(--text-2)' }}>
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to login
                </button>
                <h2 className="font-display text-lg font-semibold mb-1" style={{ color: 'var(--text-1)' }}>Forgot Password?</h2>
                <p className="text-xs mb-5" style={{ color: 'var(--text-2)' }}>Enter your email to receive a 6-digit OTP.</p>

                {error && (
                  <div className="flex items-center gap-2 rounded-lg p-3 mb-4 text-sm"
                    style={{ background: 'var(--coral)12', border: '1px solid var(--coral)35', color: 'var(--coral)' }}>
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-3)' }} />
                    <input type="email" value={fpEmail} onChange={e => { setFpEmail(e.target.value); clearError(); }}
                      placeholder="your@email.com" autoComplete="email"
                      className={inputClass} style={inputStyle} />
                  </div>
                  <button onClick={handleSendOtp} disabled={loading || !fpEmail}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all"
                    style={{ background: 'var(--accent)15', border: '1px solid var(--accent)40', color: 'var(--accent)', opacity: loading || !fpEmail ? 0.5 : 1 }}>
                    {loading ? <><RefreshCw className="w-4 h-4 animate-spin" /> Sending…</> : <><KeyRound className="w-4 h-4" /> Send OTP</>}
                  </button>
                </div>

                <div className="mt-4 p-3 rounded-xl text-xs" style={{ background: 'var(--void)', border: '1px solid var(--border)', color: 'var(--text-3)' }}>
                  <p className="font-semibold mb-1" style={{ color: 'var(--text-2)' }}>ℹ️ Demo Mode</p>
                  <p>OTP will be displayed on-screen as a toast notification. In production, connect Nodemailer with <code className="font-mono" style={{ color: 'var(--accent)' }}>GMAIL_APP_PASSWORD</code> to send real emails.</p>
                </div>
              </motion.div>
            )}

            {/* ══ OTP VERIFICATION ══ */}
            {view === 'otp' && (
              <motion.div key="otp" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                <button onClick={() => { setView('forgot'); clearError(); }}
                  className="flex items-center gap-1 text-xs mb-4 hover:underline" style={{ color: 'var(--text-2)' }}>
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>

                <div className="text-center mb-5">
                  <div className="w-14 h-14 mx-auto mb-3 rounded-2xl flex items-center justify-center"
                    style={{ background: 'var(--accent)15', border: '1px solid var(--accent)35' }}>
                    <KeyRound className="w-7 h-7" style={{ color: 'var(--accent)' }} />
                  </div>
                  <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--text-1)' }}>Enter OTP</h2>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-2)' }}>
                    6-digit code sent to <span style={{ color: 'var(--accent)' }}>{fpEmail}</span>
                  </p>
                  <p className="text-[11px] mt-1 font-mono" style={{ color: 'var(--text-3)' }}>
                    (Check the toast notification on screen)
                  </p>
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-lg p-3 mb-4 text-sm"
                    style={{ background: 'var(--coral)12', border: '1px solid var(--coral)35', color: 'var(--coral)' }}>
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
                  </div>
                )}

                {/* OTP boxes */}
                <div className="mb-5">
                  <OTPInput value={otp} onChange={v => { setOtp(v); clearError(); }} />
                </div>

                {/* Timer + Resend */}
                <div className="text-center mb-4">
                  {otpTimer > 0 ? (
                    <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                      Resend in <span className="font-mono" style={{ color: 'var(--accent)' }}>{otpTimer}s</span>
                    </p>
                  ) : (
                    <button onClick={handleResend} disabled={loading}
                      className="text-xs hover:underline font-medium transition-all"
                      style={{ color: 'var(--accent)' }}>
                      {loading ? 'Sending…' : '🔄 Resend OTP'}
                    </button>
                  )}
                </div>

                <button onClick={handleVerifyOtp} disabled={otp.join('').length < 6}
                  className="w-full py-2.5 rounded-lg text-sm font-semibold transition-all"
                  style={{ background: 'var(--accent)15', border: '1px solid var(--accent)40', color: 'var(--accent)', opacity: otp.join('').length < 6 ? 0.4 : 1 }}>
                  Verify OTP
                </button>

                {/* Progress dots */}
                <div className="flex justify-center gap-1.5 mt-4">
                  {otp.map((v, i) => (
                    <div key={i} className="w-1.5 h-1.5 rounded-full transition-all"
                      style={{ background: v ? 'var(--accent)' : 'var(--border)' }} />
                  ))}
                </div>
              </motion.div>
            )}

            {/* ══ RESET PASSWORD ══ */}
            {view === 'reset' && (
              <motion.div key="reset" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                <div className="text-center mb-5">
                  <div className="w-14 h-14 mx-auto mb-3 rounded-2xl flex items-center justify-center"
                    style={{ background: 'var(--emerald)15', border: '1px solid var(--emerald)40' }}>
                    <CheckCircle2 className="w-7 h-7" style={{ color: 'var(--emerald)' }} />
                  </div>
                  <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--text-1)' }}>Set New Password</h2>
                  <p className="text-xs mt-1" style={{ color: 'var(--emerald)' }}>✓ OTP verified successfully</p>
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-lg p-3 mb-4 text-sm"
                    style={{ background: 'var(--coral)12', border: '1px solid var(--coral)35', color: 'var(--coral)' }}>
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium" style={{ color: 'var(--text-2)' }}>New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-3)' }} />
                      <input type="password" value={newPwd.password} onChange={e => { setNewPwd(p => ({ ...p, password: e.target.value })); clearError(); }}
                        placeholder="Min. 6 characters" className={inputClass} style={inputStyle} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium" style={{ color: 'var(--text-2)' }}>Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-3)' }} />
                      <input type="password" value={newPwd.confirm} onChange={e => { setNewPwd(p => ({ ...p, confirm: e.target.value })); clearError(); }}
                        placeholder="Repeat password" className={inputClass}
                        style={{ ...inputStyle, borderColor: newPwd.confirm && newPwd.password !== newPwd.confirm ? 'var(--coral)' : 'var(--border)' }} />
                    </div>
                  </div>
                  <button onClick={handleReset} disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all"
                    style={{ background: 'var(--emerald)15', border: '1px solid var(--emerald)40', color: 'var(--emerald)', opacity: loading ? 0.5 : 1 }}>
                    {loading ? <><RefreshCw className="w-4 h-4 animate-spin" />Updating…</> : <>✓ Update Password</>}
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
