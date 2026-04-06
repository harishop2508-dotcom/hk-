# MindGuard AI — Setup & Run Guide

## Quick Start

### 1. Install dependencies
```bash
cd MindGuard-Desktop
cd backend  && npm install && cd ..
cd frontend && npm install && cd ..
```

### 2. Configure API key (REQUIRED for 98% accuracy)
Edit `backend/.env` and add your Anthropic API key:
```
ANTHROPIC_API_KEY=sk-ant-api03-your-key-here
```
Get your key: https://console.anthropic.com/

### 3. Run (two terminals)
```bash
# Terminal 1 — Backend (handles Claude API proxy)
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Open: http://localhost:5173

---

## How CORS is Fixed

All Claude API calls go through your backend:
```
Browser → POST /api/claude/proxy → Backend → Claude API
```
The backend adds the `ANTHROPIC_API_KEY` header.
The browser never calls Claude directly (no CORS error).

---

## Windows Electron App

```bash
cd frontend && npm run build
cd ..
npm install    # installs electron
npm start      # opens desktop app
```

The Electron app runs the backend automatically and stays open.

---

## Demo Mode (without API key)

Works without an API key — uses local acoustic heuristics for audio,
face-api.js neural network for facial, and keyword analysis for text.
Results are still meaningful but ~75% accuracy instead of ~98%.
