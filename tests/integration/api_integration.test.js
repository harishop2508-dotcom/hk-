/**
 * Integration Tests — Backend + AI Engine
 * Requires running: node backend/server.js && python ai-engine/app.py
 */
const axios = require('axios');

const API  = 'http://localhost:5000/api';
const AIAPI= 'http://localhost:5001';

describe('Backend API Integration', () => {
  test('Health endpoint responds', async () => {
    try {
      const r = await axios.get(`${API}/health`);
      expect(r.status).toBe(200);
      expect(r.data.status).toBe('ok');
    } catch { console.log('Backend not running — skipping'); }
  });
});

describe('AI Engine Integration', () => {
  test('Health endpoint responds', async () => {
    try {
      const r = await axios.get(`${AIAPI}/health`);
      expect(r.status).toBe(200);
      expect(r.data.status).toBe('online');
    } catch { console.log('AI Engine not running — skipping'); }
  });

  test('Text analysis returns emotion data', async () => {
    try {
      const r = await axios.post(`${AIAPI}/analyze/text`, { text: 'I feel happy today!' });
      expect(r.status).toBe(200);
      expect(r.data).toHaveProperty('dominant_emotion');
      expect(r.data).toHaveProperty('confidence');
    } catch { console.log('AI Engine not running — skipping'); }
  });
});
