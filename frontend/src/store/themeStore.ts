import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeId = 'professional' | 'midnight' | 'ocean';

export interface Theme {
  id: ThemeId;
  name: string;
  preview: { bg: string; accent: string; panel: string };
  vars: Record<string, string>;
}

export const THEMES: Theme[] = [
  {
    id: 'professional', name: 'Professional',
    preview: { bg:'#f8fafc', accent:'#2563eb', panel:'#ffffff' },
    vars: {
      '--void':    '#f0f4f8',
      '--navy':    '#e2e8f0',
      '--panel':   '#ffffff',
      '--border':  '#cbd5e1',
      '--muted':   '#94a3b8',
      '--accent':  '#2563eb',
      '--pulse':   '#7c3aed',
      '--emerald': '#059669',
      '--amber':   '#d97706',
      '--coral':   '#dc2626',
      '--text-1':  '#0f172a',
      '--text-2':  '#334155',
      '--text-3':  '#64748b',
      '--shadow':  '0 1px 3px rgba(0,0,0,0.12)',
    },
  },
  {
    id: 'midnight', name: 'Midnight Blue',
    preview: { bg:'#0f172a', accent:'#3b82f6', panel:'#1e293b' },
    vars: {
      '--void':    '#0f172a',
      '--navy':    '#1e293b',
      '--panel':   '#1e293b',
      '--border':  '#334155',
      '--muted':   '#475569',
      '--accent':  '#3b82f6',
      '--pulse':   '#8b5cf6',
      '--emerald': '#10b981',
      '--amber':   '#f59e0b',
      '--coral':   '#ef4444',
      '--text-1':  '#f1f5f9',
      '--text-2':  '#94a3b8',
      '--text-3':  '#64748b',
      '--shadow':  '0 1px 3px rgba(0,0,0,0.4)',
    },
  },
  {
    id: 'ocean', name: 'Ocean Breeze',
    preview: { bg:'#f0f9ff', accent:'#0284c7', panel:'#ffffff' },
    vars: {
      '--void':    '#f0f9ff',
      '--navy':    '#e0f2fe',
      '--panel':   '#ffffff',
      '--border':  '#bae6fd',
      '--muted':   '#7dd3fc',
      '--accent':  '#0284c7',
      '--pulse':   '#7c3aed',
      '--emerald': '#0d9488',
      '--amber':   '#d97706',
      '--coral':   '#dc2626',
      '--text-1':  '#0c4a6e',
      '--text-2':  '#075985',
      '--text-3':  '#0369a1',
      '--shadow':  '0 1px 3px rgba(0,0,0,0.1)',
    },
  },
];

interface ThemeState {
  themeId: ThemeId;
  setTheme: (id: ThemeId) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      themeId: 'professional',
      setTheme: (id) => { set({ themeId: id }); applyTheme(id); },
    }),
    { name: 'mindguard-theme' }
  )
);

export function applyTheme(id: ThemeId) {
  const theme = THEMES.find(t => t.id === id);
  if (!theme) return;
  const root = document.documentElement;
  Object.entries(theme.vars).forEach(([k, v]) => root.style.setProperty(k, v));
  document.body.style.background = theme.vars['--void'];
}

export function initTheme() {
  try {
    const stored = localStorage.getItem('mindguard-theme');
    if (stored) {
      const { state } = JSON.parse(stored);
      if (state?.themeId) { applyTheme(state.themeId); return; }
    }
  } catch {}
  applyTheme('professional');
}
