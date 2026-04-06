import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, ClipboardList, FileText, Mic, Camera, Layers,
  MousePointer, MessageSquare, Calendar, BarChart3, TrendingUp,
  Zap, Flame, Settings, ChevronDown,
  Shield, Users, AlertTriangle, Database, Activity, Cpu,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useUserDB } from '../store/mockDB';

interface NavItem {
  label: string;
  to: string;
  icon: React.ElementType;
  badge?: string | number;
  color?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
  defaultOpen?: boolean;
}

const USER_NAV: NavGroup[] = [
  {
    label: 'Overview',
    defaultOpen: true,
    items: [
      { label:'Dashboard',    to:'/dashboard',          icon:LayoutDashboard, color:'var(--accent)' },
      { label:'Assessment',   to:'/assessment',          icon:ClipboardList,   color:'var(--emerald)' },
      { label:'Mood Calendar',to:'/mood',                icon:Calendar,        color:'#f59e0b' },
    ],
  },
  {
    label: 'AI Analysis',
    defaultOpen: true,
    items: [
      { label:'Text Emotion',     to:'/analyze/text',       icon:FileText,    color:'#fbbf24' },
      { label:'Voice Emotion',    to:'/analyze/audio',      icon:Mic,         color:'#ec4899' },
      { label:'Facial Emotion',   to:'/analyze/facial',     icon:Camera,      color:'var(--emerald)' },
      { label:'Multimodal Fusion',to:'/analyze/fusion',     icon:Layers,      color:'var(--pulse)' },
      { label:'Behavioural',      to:'/analyze/behavioral', icon:MousePointer,color:'var(--pulse)' },
    ],
  },
  {
    label: 'Insights',
    defaultOpen: false,
    items: [
      { label:'AI Chatbot',    to:'/chatbot',      icon:MessageSquare, color:'var(--pulse)' },
      { label:'Reports',       to:'/reports',      icon:BarChart3,     color:'#06b6d4' },
      { label:'Forecasting',   to:'/forecasting',  icon:TrendingUp,    color:'var(--amber)' },
      { label:'Gamification',  to:'/gamification', icon:Zap,           color:'#fbbf24' },
      { label:'Burnout Check', to:'/burnout',      icon:Flame,         color:'var(--coral)' },
    ],
  },
  {
    label: 'System',
    defaultOpen: false,
    items: [
      { label:'Settings', to:'/settings', icon:Settings, color:'var(--text-2)' },
    ],
  },
];

const ADMIN_NAV: NavGroup[] = [
  {
    label: 'Admin Panel',
    defaultOpen: true,
    items: [
      { label:'Overview',      to:'/admin',                icon:Shield,   color:'var(--coral)' },
      { label:'Users',         to:'/admin/users',          icon:Users,    color:'var(--accent)' },
      { label:'Alerts',        to:'/admin/alerts',         icon:AlertTriangle, color:'var(--amber)' },
      { label:'Datasets',      to:'/admin/datasets',       icon:Database, color:'var(--emerald)' },
      { label:'AI Metrics',    to:'/admin/ai-metrics',     icon:Cpu,      color:'var(--pulse)' },
      { label:'System Health', to:'/admin/system-health',  icon:Activity, color:'#06b6d4' },
    ],
  },
];

function NavGroup({ group }: { group: NavGroup }) {
  const [open, setOpen] = useState(group.defaultOpen ?? true);
  const location = useLocation();
  const isActive = group.items.some(i => location.pathname.startsWith(i.to));

  return (
    <div className="mb-1">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center justify-between w-full px-3 py-1.5 rounded-lg transition-all"
        style={{ color: isActive ? 'var(--text-2)' : 'var(--text-3)' }}>
        <span className="text-xs font-semibold uppercase tracking-widest">{group.label}</span>
        <ChevronDown className="w-3 h-3 transition-transform" style={{ transform: open ? 'rotate(0)' : 'rotate(-90deg)' }} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden">
            <div className="space-y-0.5 pb-1">
              {group.items.map(item => (
                <NavLink key={item.to} to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all group
                    ${isActive ? 'active-nav' : ''}`
                  }
                  style={({ isActive }) => ({
                    background: isActive ? `color-mix(in srgb, ${item.color ?? 'var(--accent)'} 12%, transparent)` : 'transparent',
                    border: isActive ? `1px solid color-mix(in srgb, ${item.color ?? 'var(--accent)'} 30%, transparent)` : '1px solid transparent',
                    color: isActive ? (item.color ?? 'var(--accent)') : 'var(--text-2)',
                  })}>
                  <item.icon className="w-3.5 h-3.5 flex-shrink-0 transition-colors"
                    style={{ color: 'inherit' }} />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded-full font-bold"
                      style={{ background: 'var(--coral)20', color: 'var(--coral)' }}>
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Sidebar() {
  const { user } = useAuthStore();
  const { db }   = useUserDB();
  const navGroups = user?.role === 'admin' ? [...USER_NAV, ...ADMIN_NAV] : USER_NAV;

  // Inject live badge counts
  navGroups.forEach(g => {
    g.items.forEach(item => {
      if (item.to === '/admin/alerts') item.badge = db.alerts.filter(a => !a.resolved).length || undefined;
    });
  });

  return (
    <aside className="w-52 flex-shrink-0 flex flex-col overflow-hidden"
      style={{ background: 'var(--navy)', borderRight: '1px solid var(--border)' }}>

      {/* Scrollable nav */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {navGroups.map(g => <NavGroup key={g.label} group={g} />)}
      </div>

      {/* Footer */}
      <div className="p-3 flex-shrink-0" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="rounded-xl p-2.5" style={{ background: 'var(--panel)', border: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: 'var(--emerald)' }} />
            <p className="text-[10px] font-semibold" style={{ color: 'var(--emerald)' }}>AI Online</p>
          </div>
          <p className="text-[10px] font-mono" style={{ color: 'var(--text-3)' }}>
            {db.sessionCount} sessions · {db.points} XP
          </p>
        </div>
      </div>
    </aside>
  );
}
