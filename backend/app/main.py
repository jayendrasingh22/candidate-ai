import logging

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from app.config import get_settings
from app.llm import stream_completion
from app.models import ChatRequest, MatchRequest
from app.profile import load_profile
from app.prompts import build_chat_messages, build_match_messages
from app.ratelimit import rate_limit

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("candidate-ai")

settings = get_settings()

app = FastAPI(
    title="Candidate AI API",
    version="1.0.0",
    description="Answers questions about a candidate, and scores fit against job descriptions.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

STREAM_HEADERS = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}
FALLBACK_ERROR = "\n\nI'm having trouble responding right now. Please try again in a moment."


def _ensure_configured() -> None:
    if not get_settings().groq_api_key:
        raise HTTPException(status_code=503, detail="The AI service is not configured yet.")


async def _stream(messages: list[dict], max_tokens: int | None = None):
    try:
        async for piece in stream_completion(messages, max_tokens=max_tokens):
            yield piece
    except Exception:
        logger.exception("LLM streaming failed")
        yield FALLBACK_ERROR


def _text_stream(generator) -> StreamingResponse:
    return StreamingResponse(generator, media_type="text/plain; charset=utf-8", headers=STREAM_HEADERS)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/api/profile")
def get_profile() -> dict:
    return load_profile().model_dump(exclude_none=True)


@app.post("/api/chat", dependencies=[Depends(rate_limit)])
async def chat(request: ChatRequest):
    _ensure_configured()
    history = [m.model_dump() for m in request.history[-settings.max_history_messages:]]
    messages = build_chat_messages(load_profile(), history, request.message)
    return _text_stream(_stream(messages))


@app.post("/api/match", dependencies=[Depends(rate_limit)])
async def match(request: MatchRequest):
    _ensure_configured()
    messages = build_match_messages(load_profile(), request.job_description)
    return _text_stream(_stream(messages, max_tokens=1400))
