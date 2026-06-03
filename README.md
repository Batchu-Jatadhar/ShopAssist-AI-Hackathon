# ShopAssist AI — Emotion-Aware E-Commerce Customer Care

A production-grade AI customer support chatbot with real-time 
emotion detection, RAG-powered responses, and intelligent 
escalation. Built for FlowZint Hackathon 2026.

## What It Does
- Detects customer emotion in real time (Angry/Frustrated/
  Confused/Neutral/Positive) using fine-tuned DistilBERT
- Adapts response tone based on detected emotion
- RAG pipeline grounds responses in your knowledge base 
  using pgvector semantic search
- Hybrid escalation engine (rule-based + Random Forest ML)
- RLHF reward model selects best response candidate
- Full session memory via Redis + PostgreSQL
- Agent dashboard with live analytics
- Voice input via Web Speech API
- Sentiment trend visualization
- Order tracking simulation
- CSAT rating system

## Tech Stack
- Frontend: React + Vite
- Backend: FastAPI + SQLAlchemy async
- Database: PostgreSQL + pgvector
- Cache: Redis
- Queue: RabbitMQ
- Emotion AI: Fine-tuned DistilBERT (5-class)
- Embeddings: sentence-transformers/all-MiniLM-L6-v2
- LLM: Ollama (mistral:7b-instruct-q4_K_M) — runs locally
- Escalation ML: Random Forest (scikit-learn)
- Reward Model: TF-IDF + Logistic Regression
- Infrastructure: Docker Compose
- CI/CD: GitHub Actions (weekly retraining)
- GPU: CUDA acceleration (RTX 4070)

## Prerequisites
- NVIDIA GPU with 8GB+ VRAM
- Docker Desktop
- Ollama (https://ollama.com)
- Python 3.10+
- Node.js 18+

## Setup Instructions

1. Clone the repo
git clone <your-repo-url>
cd flowzint-hackathon

2. Copy environment variables
cp .env.example .env
Edit .env with your values

3. Start infrastructure
docker-compose up -d

4. Install Ollama model
ollama pull mistral:7b-instruct-q4_K_M

5. Install Python dependencies
pip install -r requirements.txt

6. Train the models
python training/emotion/train.py
python training/escalation/train.py
python training/train_reward_bootstrap.py

7. Start the backend
$env:PYTHONPATH="."
python -m uvicorn backend.app.main:app --port 8000

8. Start the frontend
npm install
npm run dev

9. Open the app
http://localhost:5173

## API Endpoints
- POST /chat — main chat pipeline
- GET /session/{id} — session history
- POST /feedback — thumbs up/down rating
- POST /escalate — manual escalation
- GET /analytics — session analytics (requires API key)
- GET /model/metrics — model performance (requires API key)
- GET /health — GPU and model status

## Health Check
Hit http://localhost:8000/health to verify:
- CUDA available
- GPU name and VRAM
- Emotion model device (should be cuda)
- Ollama model loaded

## Built With
FlowZint Hackathon 2026 — AI Track
