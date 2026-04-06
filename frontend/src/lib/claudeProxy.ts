/**
 * claudeProxy.ts - Routes Claude API through backend proxy (fixes CORS)
 * All pages import callClaude from here instead of direct fetch.
 */

const PROXY  = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api') + '/claude/proxy';
const DIRECT = 'https://api.anthropic.com/v1/messages';

export interface ClaudeMsg { role: 'user'|'assistant'; content: string; }

export async function callClaude(opts: {
  system?:     string;
  messages:    ClaudeMsg[];
  max_tokens?: number;
}): Promise<string> {
  const body = JSON.stringify({
    model:      'claude-sonnet-4-20250514',
    max_tokens: opts.max_tokens || 600,
    system:     opts.system,
    messages:   opts.messages,
  });

  // 1. Try backend proxy (no CORS issues)
  try {
    const r = await fetch(PROXY, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    if (r.ok) {
      const d = await r.json();
      const t = d.content?.find((c:any) => c.type==='text')?.text || '';
      if (t) return t;
    }
  } catch { /* proxy not running */ }

  // 2. Direct (works in Electron with webSecurity:false)
  try {
    const r = await fetch(DIRECT, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    if (!r.ok) throw new Error(`Claude ${r.status}`);
    const d = await r.json();
    return d.content?.find((c:any) => c.type==='text')?.text || '';
  } catch (e) {
    throw new Error(`Claude unavailable: ${e}`);
  }
}
