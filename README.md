# 🤖 AI Agent — Gemini-Powered Chat Interface

A ChatGPT-style AI agent built with **React + Vite** (frontend) and **Vercel Serverless Functions** (backend), powered by **Google Gemini** via LangChain. Includes tool-calling agents for weather, calculations, and search.

## 🚀 Live Preview

[![Live on Vercel](https://img.shields.io/badge/Vercel-Live%20Preview-black?style=for-the-badge&logo=vercel)](https://ai-agent-cgg7o077k-mythili-s-projects1.vercel.app)

> **Preview URL:** https://ai-agent-cgg7o077k-mythili-s-projects1.vercel.app

---

## ✨ Features

- 💬 ChatGPT-style UI with message history and sidebar
- 🔑 Bring-your-own Gemini API key (set via Settings modal)
- 🌤️ Weather tool (city-based mock data)
- 🧮 Calculator tool (safe expression evaluator)
- 🔍 Search simulation tool
- 📝 Markdown rendering with syntax highlighting
- 🎙️ Voice mode simulation UI
- ⚡ Deployed on Vercel (serverless, zero cold start for small payloads)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Vanilla CSS (dark theme) |
| AI/LLM | Google Gemini 2.0 Flash via `@langchain/google-genai` |
| Backend | Vercel Serverless Functions (Node.js) |
| Deployment | Vercel |

---

## 🔧 Local Development

```bash
# Clone the repo
git clone https://github.com/mythili7605/AI-AGENT.git
cd AI-AGENT

# Install dependencies
npm install

# Create .env file
cp .env.example .env
# Add your Gemini API key to .env

# Start frontend + backend together
npm run dev
```

> The frontend runs on `http://localhost:5173` and the backend on `http://localhost:3001`

---

## 🌐 Deploying to Vercel

```bash
npm install -g vercel
vercel --prod
```

Set the `VITE_GEMINI_API_KEY` environment variable in your Vercel project dashboard for server-side key usage.

---

## 📁 Project Structure

```
AI-AGENT/
├── api/
│   └── chat.js          # Vercel serverless function (AI agent logic)
├── src/
│   ├── App.tsx           # Main React chat UI
│   ├── index.css         # Dark theme styles
│   └── main.tsx
├── server/
│   └── index.js          # Local Express server (for dev only)
├── vercel.json           # Vercel deployment config
├── vite.config.ts
└── package.json
```

---

## 🔑 API Key Setup

1. Visit [Google AI Studio](https://aistudio.google.com/)
2. Generate an API key
3. Either:
   - Add it to `.env` as `VITE_GEMINI_API_KEY=your_key` (local)
   - Enter it in the app's **Settings** panel (🔑 icon in top-right)
   - Set it as a Vercel Environment Variable for production

---

*Built by [mythili7605](https://github.com/mythili7605)*
