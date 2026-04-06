import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { initTheme } from './store/themeStore';
import './styles/globals.css';

// Apply persisted theme before first paint (prevents flash)
initTheme();

// ── Clipboard fix — remove any injected copy-prevention ──────────
try {
  document.oncopy = null;
  document.oncut  = null;
  document.onselectstart = null;
} catch {}

// ── Global clipboard helper ───────────────────────────────────────
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const el = document.createElement('textarea');
    el.value = text;
    el.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch { return false; }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries:   { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false },
    mutations: { retry: 0 },
  },
});

const TOAST_STYLE = {
  background: 'var(--panel)',
  color:      'var(--text-1)',
  border:     '1px solid var(--border)',
  fontFamily: 'DM Sans, sans-serif',
  fontSize:   '13px',
  borderRadius:'10px',
  maxWidth:   '400px',
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <Toaster
        position="top-right"
        gutter={8}
        toastOptions={{
          style:   TOAST_STYLE,
          duration:3500,
          success: { duration:3000, iconTheme:{ primary:'var(--emerald)', secondary:'var(--void)' } },
          error:   { duration:4500, iconTheme:{ primary:'var(--coral)',   secondary:'var(--void)' } },
          loading: { duration:Infinity },
        }}
      />
    </QueryClientProvider>
  </React.StrictMode>
);
