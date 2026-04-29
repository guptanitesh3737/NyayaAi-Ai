# Nyaya AI (न्याय AI) - Bilingual Legal Assistant for Nepal

Nyaya AI is an AI-powered legal assistant designed to help Nepalese citizens understand their rights in both Nepali and English.

## Features
- **Bilingual RAG**: Uses FAISS and LangChain for retrieval from Nepal's legal documents.
- **Bilingual Interface**: Seamless switching between English and Nepali.
- **Source Citations**: Every answer includes references to specific legal acts/articles.
- **Categories**: Specialized guidance for Labour, Property, Criminal, etc.

## Setup Instructions

### 1. Environment Variables
Create a `.env` file in the root directory (copy from `.env.example`):
```env
GEMINI_API_KEY=your_gemini_key
GROQ_API_KEY=your_groq_key
```

### 2. Running with Docker (Production)
```bash
docker-compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000`

### 3. Local Development (Node-based Preview)
The preview in AI Studio uses a built-in Node server for immediate feedback.
```bash
npm install
npm run dev
```

## Tech Stack
- **Backend**: Python/FastAPI, FAISS, LangChain, Groq (LLaMA-3)
- **Frontend**: React, Tailwind CSS, i18next, Motion
- **Embeddings**: paraphrase-multilingual-MiniLM-L12-v2

## Disclaimer
This application is for informational purposes only and does not constitute formal legal advice. Always consult a qualified legal professional in Nepal for specific cases.
