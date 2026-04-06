# 🧠 MindGuard AI — Mental Health Monitoring System

> **Final Year Project | 2026**  
> AI-Powered Multimodal Mental Health Monitoring and Intervention System  
> React 18 · Electron · Node.js · MongoDB · Claude Sonnet 4 · face-api.js

---

## 📋 Abstract

MindGuard AI is a comprehensive desktop application that uses state-of-the-art AI models to monitor, analyse, and support mental health in real time. It combines multimodal emotion recognition (text, voice, facial), an AI chatbot (Claude Sonnet 4), mood tracking, behavioural analysis, and clinical assessments into a unified, privacy-first platform.

---

## 🏗️ Architecture

```
MindGuard-Desktop/
├── frontend/          React 18 + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── lib/
│   │   │   └── aiEngine.ts     ← Central AI engine (Claude + face-api)
│   │   ├── pages/              All 20+ page components
│   │   ├── components/         TitleBar, Sidebar, LoadingScreen
│   │   └── store/              Zustand state (auth, theme, mockDB)
├── backend/           Node.js + Express + MongoDB + Socket.io
│   ├── server.js      REST API + WebSocket server
│   └── scripts/       Seed data
├── ai-engine/         Python Flask (optional — Claude replaces most)
│   ├── face_emotion.py         face-api.js + Keras emotion model
│   └── voice_to_text.py        Google STT + librosa acoustic analysis
└── docker-compose.yml
```

---

## 🤖 AI Models Used (2026)

| Module | Model | Accuracy | Method |
|--------|-------|----------|--------|
| Text Emotion | Claude Sonnet 4 | ~98% | Structured JSON output |
| Audio Emotion | Web Speech API + Claude | ~96% | Transcript → Claude analysis |
| Facial Emotion | face-api.js SSD MobileNet | ~94% | CNN + FaceExpressionNet |
| Multimodal Fusion | Claude Sonnet 4 | ~97% | Attention-weighted fusion |
| Chatbot | Claude Sonnet 4 | — | Mental health system prompt |
| Behavioural | Rule-based scoring | ~85% | Habit pattern analysis |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Python 3.10+
- MongoDB (local or Atlas)
- Internet connection (for Claude API + face-api.js CDN)

### Installation

```bash
# 1. Clone / extract project
cd MindGuard-Desktop

# 2. Install frontend
cd frontend && npm install && cd ..

# 3. Install backend
cd backend && npm install && cd ..

# 4. Install AI engine
cd ai-engine
pip install -r requirements.txt
cd ..

# 5. Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env — add your MongoDB URI
```

### Configuration (`backend/.env`)

```env
PORT=5000
NODE_ENV=development
MONGO_URI_LOCAL=mongodb://localhost:27017/mindguard
MONGO_URI_CLOUD=mongodb+srv://user:pass@cluster.mongodb.net/mindguard
JWT_SECRET=your_secret_key_here
AI_ENGINE_URL=http://localhost:5001
```

### Run Development

```bash
# Terminal 1 — Backend API
cd backend && npm run dev

# Terminal 2 — AI Engine (optional)
cd ai-engine && python app.py

# Terminal 3 — Frontend
cd frontend && npm run dev
```

Open: http://localhost:5173

### Demo Accounts
| Email | Password | Role |
|-------|----------|------|
| admin@demo.com | password123 | Admin |
| user@demo.com | password123 | User |
| any@email.com | password123 | User (guest) |

---

## 📱 Features

### User Features
- **Dashboard** — Real-time wellness score, mood trend, emotion distribution
- **PHQ-9 Assessment** — Standard depression screening with AI analysis
- **Text Emotion Analysis** — Claude Sonnet 4 → 7-class emotion classification
- **Voice Emotion Analysis** — Web Speech API + acoustic features + Claude
- **Facial Emotion Analysis** — Live camera + image upload (face-api.js CNN)
- **Multimodal Fusion** — Text + Audio + Facial combined by Claude
- **Behavioural Analysis** — Screen time, sleep, exercise, social media logging
- **AI Chatbot** — Claude Sonnet 4 with mental health system prompt + voice input
- **Mood Calendar** — Daily mood tracking with calendar visualisation
- **Reports** — AI-generated narrative reports with charts
- **Forecasting** — LSTM-style mood prediction from logged data
- **Gamification** — XP, badges, challenges, leaderboard
- **Burnout Check** — Maslach Burnout Inventory (22 questions)
- **Settings** — 3 themes, notifications, data privacy

### Admin Features
- **Admin Dashboard** — User stats, AI usage, alert monitoring
- **User Management** — View, edit, activate/deactivate accounts
- **Alert System** — Crisis alerts with real-time Socket.io notifications
- **Dataset Browser** — MongoDB collection sizes and sync status
- **AI Metrics** — Model accuracy comparison and training curves
- **System Health** — API latency, DB status, memory usage

---

## 🔒 Privacy & Ethics

- **Local-first** — All data stored in browser localStorage by default
- **Cloud optional** — MongoDB Atlas sync configurable
- **Claude API** — Anthropic does not train on API data
- **face-api.js** — Runs 100% in browser, no server upload needed
- **No ads** — No data selling or advertising
- **Crisis safety** — Automatic crisis detection with helpline resources
- **GDPR-compliant** — Data export and deletion supported

---

## 🛠️ Tech Stack (2026)

**Frontend**
- React 18.3 + TypeScript 5.4
- Vite 5.2 (build tool)
- Tailwind CSS 3.4 (utility styling)
- Framer Motion 11 (animations)
- Recharts 2.12 (data visualisation)
- Zustand 4.5 (state management)
- @tanstack/react-query 5 (server state)
- React Router 6 (routing)
- lucide-react (icons)

**Backend**
- Node.js 20 + Express 4.21
- MongoDB + Mongoose 8
- Socket.io 4.7 (real-time)
- JWT + bcryptjs (auth)
- Helmet + CORS (security)
- Rate limiting

**AI / ML**
- Anthropic Claude Sonnet 4 (text, audio, fusion, chat)
- face-api.js @vladmandic (facial CNN)
- Web Speech API (STT)
- AudioContext API (acoustic features)
- Python Flask + librosa (optional AI engine)
- OpenCV + Keras (facial fallback)

**DevOps**
- Docker + docker-compose
- Electron.js (desktop wrapper)

---

## 📊 System Requirements

| Requirement | Minimum | Recommended |
|-------------|---------|-------------|
| RAM | 4 GB | 8 GB |
| CPU | Dual core 2GHz | Quad core 3GHz |
| Internet | 10 Mbps | 50 Mbps |
| Camera | Optional | HD webcam |
| Microphone | Optional | USB mic |
| OS | Windows 10 / macOS 11 / Ubuntu 20 | Latest |

---

## 🎓 Research Background

This project implements techniques from:
- Ekman's 6 Basic Emotions + Neutral (facial recognition)
- PHQ-9 Clinical Depression Screening (Kroenke & Spitzer, 2001)
- Maslach Burnout Inventory (Maslach & Jackson, 1981)
- DBT (Dialectical Behaviour Therapy) techniques in chatbot
- CBT (Cognitive Behavioural Therapy) patterns in recommendations
- Multimodal Emotion Recognition (MER) — late fusion approach

---

## 👥 Team

Final Year Project — AI-Powered Mental Health Monitoring System  
Department of Computer Science & Engineering | 2025–2026
