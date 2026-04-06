/**
 * mockDB — per-user localStorage database
 * Key format: mindguard_db_{userId}
 * New users always start with zero data.
 */

export interface EmotionRecord {
  id: string; userId: string; userName: string;
  type: 'facial'|'text'|'audio'|'fusion'|'behavioral';
  emotion: string; confidence: number;
  emotionScores: Record<string,number>;
  gazeStability?: number; microExpressionCount?: number;
  blinkRate?: number; attentionScore?: number;
  riskLevel: string; timestamp: string;
}
export interface MoodRecord   { id:string; userId:string; score:number; emotion:string; note:string; date:string; }
export interface AssessmentRecord { id:string; userId:string; type:string; totalScore:number; severity:string; riskLevel:string; timestamp:string; }
export interface ChatRecord   { id:string; userId:string; userName:string; role:'user'|'assistant'; content:string; sentiment:string; timestamp:string; }
export interface AlertRecord  { id:string; userId:string; type:string; severity:string; message:string; resolved:boolean; timestamp:string; }

export interface DB {
  emotionAnalysis: EmotionRecord[];
  moods:           MoodRecord[];
  assessments:     AssessmentRecord[];
  chats:           ChatRecord[];
  alerts:          AlertRecord[];
  sessionCount:    number;
  points:          number;
  streak:          number;
  badges:          string[];
  lastActive:      string;
}

const EMPTY = (): DB => ({
  emotionAnalysis:[], moods:[], assessments:[], chats:[], alerts:[],
  sessionCount:0, points:0, streak:0, badges:[], lastActive: new Date().toISOString(),
});

const key = (uid: string) => `mindguard_db_${uid}`;

export function loadDB(uid: string): DB {
  try {
    const raw = localStorage.getItem(key(uid));
    if (!raw) return EMPTY();
    return { ...EMPTY(), ...JSON.parse(raw) };
  } catch { return EMPTY(); }
}

export function saveDB(uid: string, db: DB): void {
  try { localStorage.setItem(key(uid), JSON.stringify(db)); } catch {}
}

export function clearDB(uid: string): void {
  localStorage.removeItem(key(uid));
}

/* ── React hook ─────────────────────────────────────────────────── */
import { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from './authStore';

export function useUserDB() {
  const user = useAuthStore(s => s.user);
  const uid  = user?._id || 'guest';

  const [db, setDbState] = useState<DB>(() => loadDB(uid));

  // Reload when user changes (login / logout / switch)
  useEffect(() => {
    setDbState(loadDB(uid));
  }, [uid]);

  const setDB = useCallback((updater: (prev: DB) => DB) => {
    setDbState(prev => {
      const next = updater(prev);
      saveDB(uid, next);
      return next;
    });
  }, [uid]);

  return { db, setDB, uid };
}
