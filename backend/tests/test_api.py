import pytest
from fastapi.testclient import TestClient

from app import main as main_module
from app.config import get_settings
from app.profile import load_profile
from app.prompts import build_chat_messages
from app.ratelimit import _hits


@pytest.fixture
def captured() -> list:
    return []


@pytest.fixture
def client(monkeypatch, captured):
    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    get_settings.cache_clear()
    load_profile.cache_clear()
    _hits.clear()

    async def fake_stream(messages, max_tokens=None):
        captured.append(messages)
        for part in ["Hello", " from ", "the test."]:
            yield part

    monkeypatch.setattr(main_module, "stream_completion", fake_stream)
    with TestClient(main_module.app) as test_client:
        yield test_client
    get_settings.cache_clear()


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_profile_is_served_and_valid(client):
    data = client.get("/api/profile").json()
    assert data["name"] == "Jayendra Singh"
    assert data["education"][0]["score"] == "CGPA 7.10"
    assert len(data["projects"]) == 4
    assert data["projects"][0]["url"].startswith("https://github.com/")


def test_chat_streams_plain_text(client):
    response = client.post("/api/chat", json={"message": "Tell me about this candidate."})
    assert response.status_code == 200
    assert response.text == "Hello from the test."
    assert response.headers["content-type"].startswith("text/plain")


def test_chat_rejects_blank_message(client):
    response = client.post("/api/chat", json={"message": "   "})
    assert response.status_code == 422


def test_chat_rejects_oversized_message(client):
    response = client.post("/api/chat", json={"message": "x" * 1001})
    assert response.status_code == 422


def test_chat_returns_503_without_api_key(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "")
    get_settings.cache_clear()
    with TestClient(main_module.app) as test_client:
        response = test_client.post("/api/chat", json={"message": "Hi"})
    assert response.status_code == 503
    get_settings.cache_clear()


def test_history_is_truncated_to_configured_limit(client, captured):
    history = [{"role": "user" if i % 2 == 0 else "assistant", "content": f"turn {i}"} for i in range(30)]
    client.post("/api/chat", json={"message": "Which one was hardest?", "history": history})
    messages = captured[-1]
    # system + last 12 history turns + current user message
    assert len(messages) == 1 + 12 + 1
    assert messages[-2]["content"] == "turn 29"


def test_match_rejects_short_job_description(client):
    response = client.post("/api/match", json={"job_description": "Backend developer"})
    assert response.status_code == 422


def test_match_streams_analysis(client, captured):
    jd = "We are hiring a backend engineer with Java, Spring Boot, REST API design and SQL experience."
    response = client.post("/api/match", json={"job_description": jd})
    assert response.status_code == 200
    assert "from the test" in response.text
    assert "<job_description>" in captured[-1][-1]["content"]


def test_system_prompt_enforces_honesty_rules():
    profile = load_profile()
    messages = build_chat_messages(profile, [], "Hi")
    system = messages[0]["content"]
    assert "Jayendra" in system
    assert "Never invent facts" in system
    assert "CGPA 7.10" in system
    assert messages[-1] == {"role": "user", "content": "Hi"}
