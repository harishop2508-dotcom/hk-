import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const AI_BASE  = import.meta.env.VITE_AI_URL  || 'http://localhost:5001';

// ─── Main API ──────────────────────────────────────────────────────────────────
export const api = axios.create({ baseURL: API_BASE, timeout: 30_000 });

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) useAuthStore.getState().logout();
    return Promise.reject(err);
  }
);

// ─── AI Engine API ─────────────────────────────────────────────────────────────
export const aiApi = axios.create({ baseURL: AI_BASE, timeout: 60_000 });

aiApi.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Auth endpoints ────────────────────────────────────────────────────────────
export const authAPI = {
  register:      (d: any)  => api.post('/auth/register', d),
  login:         (d: any)  => api.post('/auth/login', d),
  me:            ()        => api.get('/auth/me'),
  updateProfile: (d: any)  => api.put('/auth/profile', d),
  changePassword:(d: any)  => api.put('/auth/password', d),
};

// ─── Assessment endpoints ──────────────────────────────────────────────────────
export const assessmentAPI = {
  submit:  (d: any)  => api.post('/assessments', d),
  history: (p?: any) => api.get('/assessments', { params: p }),
  getById: (id: string) => api.get(`/assessments/${id}`),
};

// ─── Mood endpoints ────────────────────────────────────────────────────────────
export const moodAPI = {
  log:     (d: any)  => api.post('/mood', d),
  history: (p?: any) => api.get('/mood', { params: p }),
  calendar:(year: number, month: number) => api.get(`/mood/calendar/${year}/${month}`),
};

// ─── Chat endpoints ────────────────────────────────────────────────────────────
export const chatAPI = {
  send:    (d: any)  => api.post('/chat', d),
  history: (p?: any) => api.get('/chat/history', { params: p }),
  clear:   ()        => api.delete('/chat/history'),
};

// ─── Alert endpoints ───────────────────────────────────────────────────────────
export const alertAPI = {
  list:   (p?: any) => api.get('/alerts', { params: p }),
  resolve:(id: string) => api.put(`/alerts/${id}/resolve`),
};

// ─── Reports endpoints ─────────────────────────────────────────────────────────
export const reportAPI = {
  generate: (p?: any) => api.get('/reports/generate', { params: p }),
  list:     ()        => api.get('/reports'),
};

// ─── Admin endpoints ───────────────────────────────────────────────────────────
export const adminAPI = {
  stats:       ()          => api.get('/admin/stats'),
  users:       (p?: any)   => api.get('/admin/users', { params: p }),
  userDetail:  (id: string)=> api.get(`/admin/users/${id}`),
  updateUser:  (id: string, d: any) => api.put(`/admin/users/${id}`, d),
  deleteUser:  (id: string)=> api.delete(`/admin/users/${id}`),
  loginLogs:   (p?: any)   => api.get('/admin/login-logs', { params: p }),
  alerts:      (p?: any)   => api.get('/admin/alerts', { params: p }),
  datasets:    ()          => api.get('/admin/datasets'),
  syncStatus:  ()          => api.get('/admin/sync-status'),
  systemHealth:()          => api.get('/admin/health'),
};

// ─── AI Engine endpoints ───────────────────────────────────────────────────────
export const aiEngineAPI = {
  analyzeText:    (d: any) => aiApi.post('/analyze/text', d),
  analyzeAudio:   (fd: FormData) => aiApi.post('/analyze/audio', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  analyzeFacial:  (fd: FormData) => aiApi.post('/analyze/facial', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  fusionAnalysis: (d: any) => aiApi.post('/analyze/fusion', d),
  explainResult:  (d: any) => aiApi.post('/explain', d),
  modelMetrics:   ()       => aiApi.get('/metrics'),
  healthCheck:    ()       => aiApi.get('/health'),
};
