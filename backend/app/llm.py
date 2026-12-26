from collections.abc import AsyncIterator

from groq import AsyncGroq

from app.config import get_settings

_client: AsyncGroq | None = None


class LLMNotConfigured(RuntimeError):
    """Raised when GROQ_API_KEY is missing."""


def _get_client() -> AsyncGroq:
    global _client
    api_key = get_settings().groq_api_key
    if not api_key:
        raise LLMNotConfigured("GROQ_API_KEY is not set.")
    if _client is None:
        _client = AsyncGroq(api_key=api_key)
    return _client


async def stream_completion(messages: list[dict], max_tokens: int | None = None) -> AsyncIterator[str]:
    """Yield text fragments from Groq as they arrive."""
    settings = get_settings()
    client = _get_client()
    stream = await client.chat.completions.create(
        model=settings.groq_model,
        messages=messages,
        temperature=settings.llm_temperature,
        max_tokens=max_tokens or settings.llm_max_tokens,
        stream=True,
    )
    async for chunk in stream:
        delta = chunk.choices[0].delta.content if chunk.choices else None
        if delta:
            yield delta
