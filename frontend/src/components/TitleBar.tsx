import React from 'react';
import { Brain, Minus, Square, X } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';

export default function TitleBar() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isElectron = typeof (window as any).__electronAPI !== 'undefined';

  return (
    <div className="flex items-center h-10 px-4 flex-shrink-0 drag-region select-none"
      style={{ background: 'var(--navy)', borderBottom: '1px solid var(--border)' }}>

      {/* Logo */}
      <div className="flex items-center gap-2 no-drag">
        <div className="w-6 h-6 rounded-lg flex items-center justify-center"
          style={{ background: 'var(--accent)18', border: '1px solid var(--accent)35' }}>
          <Brain className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
        </div>
        <span className="font-display text-sm font-bold" style={{ color: 'var(--text-1)' }}>
          MindGuard AI
        </span>
        <span className="text-[9px] px-1.5 py-0.5 rounded font-mono"
          style={{ background: 'var(--accent)12', border: '1px solid var(--accent)25', color: 'var(--accent)' }}>
          v2.0
        </span>
      </div>

      <div className="flex-1" />

      {/* User + logout */}
      {isAuthenticated && (
        <div className="flex items-center gap-3 no-drag">
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold"
              style={{ background: 'var(--accent)20', color: 'var(--accent)' }}>
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <span className="text-sm font-medium" style={{ color: 'var(--text-2)' }}>{user?.name}</span>
            {user?.role === 'admin' && (
              <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold"
                style={{ background: 'var(--coral)18', border: '1px solid var(--coral)35', color: 'var(--coral)' }}>
                ADMIN
              </span>
            )}
          </div>
          <button onClick={handleLogout}
            className="text-[11px] px-2 py-0.5 rounded-md transition-all"
            style={{ border: '1px solid var(--border)', color: 'var(--text-3)' }}>
            Logout
          </button>
        </div>
      )}

      {/* Window controls (Electron only) */}
      {isElectron && (
        <div className="flex items-center gap-1 ml-3 no-drag">
          {[
            { icon: Minus,  action: 'minimize', color: '#fbbf24' },
            { icon: Square, action: 'maximize', color: '#34d399' },
            { icon: X,      action: 'close',    color: '#f87171' },
          ].map(({ icon: Icon, action, color }) => (
            <button key={action}
              onClick={() => (window as any).__electronAPI?.windowControl(action)}
              className="w-5 h-5 rounded-full flex items-center justify-center opacity-70 hover:opacity-100"
              style={{ background: color + '25', border: `1px solid ${color}40` }}>
              <Icon className="w-2.5 h-2.5" style={{ color }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
