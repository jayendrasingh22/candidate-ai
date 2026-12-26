# Jayendra Singh | AI Representative

A portfolio website where recruiters can chat with an AI that answers questions about the candidate, using only a verified profile. It also scores fit against a pasted job description.

```
 Browser (React + Vite)                        FastAPI (Python)                 Groq LLM
 ┌──────────────────────┐   POST /api/chat     ┌──────────────────────┐  stream  ┌───────────┐
 │ Chat UI, history,    │ ───────────────────▶ │ validate input       │ ───────▶ │ llama-3.3 │
 │ streaming, copy,     │   text/plain stream  │ rate limit           │          │ 70b       │
 │ dark mode            │ ◀─────────────────── │ build prompt         │ ◀─────── └───────────┘
 └──────────────────────┘   POST /api/match    │ + profile JSON       │
                                              └──────────────────────┘
                                                        ▲
                                                        │ load and validate once
                                                 data/candidate.json
```

## Design decisions

- **Single source of truth.** Everything the AI may say comes from `backend/data/candidate.json`. The prompt forbids invention and tells the model to say "that isn't in the profile" instead of guessing.
- **Stateless backend.** The browser sends the last 12 turns with each request, so the server holds no session state and scales horizontally with no database.
- **Streaming end to end.** The server forwards tokens as Groq produces them, and the browser reads them with `ReadableStream`, so text appears within about a second.
- **Validation at the edge.** Pydantic enforces message length, history size, and job description length before any LLM call, which protects the free quota.
- **Rate limiting.** A per-IP sliding window (20 requests per minute by default) limits abuse.
- **Prompt-injection guard.** Job descriptions and visitor messages are treated as data. The system prompt says so explicitly.

## Project layout

```
candidate-ai/
├── backend/
│   ├── app/
│   │   ├── main.py        # FastAPI routes: /api/health, /api/profile, /api/chat, /api/match
│   │   ├── config.py      # Settings from environment variables
│   │   ├── models.py      # Pydantic schemas for profile and requests
│   │   ├── profile.py     # Loads and validates candidate.json
│   │   ├── prompts.py     # Honesty-first system prompts
│   │   ├── llm.py         # Groq streaming client
│   │   └── ratelimit.py   # Per-IP limiter
│   ├── data/candidate.json
│   ├── tests/test_api.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   ├── api.js                # fetch + stream reader
    │   ├── styles.css            # design tokens, light and dark themes
    │   └── components/           # Header, ChatPanel, MessageBubble, Composer, MatchPanel
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── .env.example
```

## Run locally

**1. Backend**

```bash
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                    # then add your GROQ_API_KEY
uvicorn app.main:app --reload --port 8000
```

Get a free key at https://console.groq.com. Open http://localhost:8000/docs for interactive API docs.

**2. Frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to the backend, so no CORS setup is needed in development.

**3. Tests**

```bash
cd backend && pytest -q
```

The tests stub the LLM, so they run without a Groq key.

## Update the profile (no code changes)

Edit `backend/data/candidate.json`, then restart the server. The schema is validated at startup, so a typo fails fast with a clear error. Add a line to `notes` for anything recruiters often ask about that is not in the profile, such as notice period or visa status. The AI will then answer those honestly.

## Deploy

**Backend on Render (free web service)**
- New Web Service, connect the GitHub repo, set the root directory to `backend`.
- Runtime: Python 3 or Docker (the included Dockerfile works as-is).
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment variables: `GROQ_API_KEY`, `CORS_ORIGINS` (your Vercel URL, comma-separated if you have several).

**Frontend on Vercel (free)**
- Import the repo, set the root directory to `frontend`. Vercel detects Vite automatically.
- Environment variable: `VITE_API_URL` = your Render URL, for example `https://candidate-ai-api.onrender.com`.
- Redeploy after changing environment variables, since Vite inlines them at build time.

Free Render instances sleep after inactivity, so the first request can take about 30 seconds. Mention this in the UI or use a free uptime pinger if recruiters will see it live.

## API reference

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/api/health` | none | `{"status": "ok"}` |
| GET | `/api/profile` | none | Candidate profile JSON |
| POST | `/api/chat` | `{"message": str, "history": [{"role", "content"}]}` | Streamed `text/plain` |
| POST | `/api/match` | `{"job_description": str}` (40 to 10,000 chars) | Streamed Markdown with score and sections |

Errors use standard status codes: 422 for invalid input, 429 when rate limited, 503 when `GROQ_API_KEY` is missing.

## Roadmap ideas

- Upload a new resume and have the profile extracted automatically with an LLM (structured output via Pydantic).
- Voice input with the Web Speech API, and text-to-speech for answers.
- Generate interview questions from the resume.
- Export the chat as PDF.
- Hindi UI strings, using the existing language rule in the prompt.
