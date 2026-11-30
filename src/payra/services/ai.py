"""Payra AI — Gemini free-tier assistant (separate from human chat).

Security / cost:
- Key only from local .env (never logged or committed).
- Caps prompt size, history, and output tokens.
- No billing upgrade path in-app; 429 quota → clear user message.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx

from payra.config import gemini_api_key, gemini_model, gemini_ready

_DATA_DIR = Path.home() / ".payra"
_HISTORY_FILE = _DATA_DIR / "ai_history.json"

# Free-tier friendly caps (keep requests small → fewer tokens / day).
MAX_INPUT_CHARS = 1500
MAX_HISTORY_MESSAGES = 12  # user+model turns kept in context
MAX_OUTPUT_TOKENS = 512
REQUEST_TIMEOUT_S = 45.0

_SYSTEM = (
    "You are Payra AI, a helpful campus chat assistant inside the Payra desktop app. "
    "Keep answers short and clear. Prefer Bangla or English to match the user. "
    "Do not invent private chat data you cannot see."
)


class AiError(Exception):
    """Base AI error with a user-facing message."""


class AiNotConfiguredError(AiError):
    pass


class AiQuotaExceededError(AiError):
    """Daily free quota used up — wait until reset (midnight Pacific)."""


class AiRateLimitedError(AiError):
    """Per-minute free limit — wait a short moment."""


def is_ready() -> bool:
    return gemini_ready()


@dataclass
class AiMessage:
    role: str  # "user" | "model"
    text: str


def load_history() -> list[AiMessage]:
    if not _HISTORY_FILE.exists():
        return []
    try:
        raw = json.loads(_HISTORY_FILE.read_text(encoding="utf-8"))
        if not isinstance(raw, list):
            return []
        out: list[AiMessage] = []
        for item in raw:
            if not isinstance(item, dict):
                continue
            role = str(item.get("role") or "")
            text = str(item.get("text") or "").strip()
            if role in {"user", "model"} and text:
                out.append(AiMessage(role=role, text=text))
        return out
    except (OSError, json.JSONDecodeError, TypeError):
        return []


def save_history(messages: list[AiMessage]) -> None:
    _DATA_DIR.mkdir(parents=True, exist_ok=True)
    payload = [{"role": m.role, "text": m.text} for m in messages[-80:]]
    _HISTORY_FILE.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def clear_history() -> None:
    if _HISTORY_FILE.exists():
        _HISTORY_FILE.unlink()


def _api_message(body: str) -> str:
    try:
        data = json.loads(body)
        err = data.get("error") or {}
        if isinstance(err, dict) and err.get("message"):
            return str(err["message"])
    except (json.JSONDecodeError, TypeError):
        pass
    return body.strip().replace("\n", " ")[:220]


def _classify_http_error(status: int, body: str) -> AiError:
    lower = body.lower()
    api_msg = _api_message(body)
    if status == 429 or "resource_exhausted" in lower:
        if "perday" in lower or "per_day" in lower or "requestsperday" in lower:
            return AiQuotaExceededError(
                "Free daily limit reached for Payra AI.\n\n"
                "Google’s free Gemini quota resets around midnight Pacific time. "
                "Try again tomorrow — Payra will not turn on billing for you."
            )
        return AiRateLimitedError(
            "Free rate limit hit (too many requests this minute).\n\n"
            "Wait about a minute, then send again. Still on the free tier — no billing."
        )
    if status in (401, 403) or "api_key" in lower or "api key" in lower:
        return AiNotConfiguredError(
            "Gemini API key is missing or invalid.\n\n"
            "Add GEMINI_API_KEY to your local .env (see .env.example). "
            "Never commit the key to git."
        )
    if status == 503 or "unavailable" in lower or "high demand" in lower:
        return AiRateLimitedError(
            "Gemini is busy right now (free tier).\n\n"
            "Wait a moment and try again — this is temporary, not a billing issue."
        )
    if status == 404 or "not_found" in lower or "no longer available" in lower:
        hint = api_msg or f"Model “{gemini_model()}” is not available."
        return AiError(
            f"{hint}\n\n"
            "In .env set GEMINI_MODEL=gemini-3.5-flash-lite "
            "(or gemini-flash-lite-latest) and restart Payra."
        )
    return AiError(api_msg or f"Gemini request failed (HTTP {status}).")


def ask(prompt: str, history: list[AiMessage] | None = None) -> str:
    """Send one user turn; returns model text. Raises AiError subclasses."""
    if not gemini_ready():
        raise AiNotConfiguredError(
            "Payra AI needs a free Gemini API key.\n\n"
            "1. Create a key at https://aistudio.google.com/apikey\n"
            "2. Put GEMINI_API_KEY=… in the project .env (gitignored)\n"
            "3. Restart Payra"
        )

    text = (prompt or "").strip()
    if not text:
        raise AiError("Type a message first.")
    if len(text) > MAX_INPUT_CHARS:
        raise AiError(
            f"Message is too long for free-tier use (max {MAX_INPUT_CHARS} characters)."
        )

    prior = list(history or [])[-MAX_HISTORY_MESSAGES:]
    contents: list[dict[str, Any]] = []
    for msg in prior:
        contents.append(
            {
                "role": "user" if msg.role == "user" else "model",
                "parts": [{"text": msg.text}],
            }
        )
    contents.append({"role": "user", "parts": [{"text": text}]})

    model = gemini_model()
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model}:generateContent"
    )
    # Key only as query param for Google’s public generateContent API —
    # never written to history files or UI logs.
    params = {"key": gemini_api_key()}
    payload = {
        "system_instruction": {"parts": [{"text": _SYSTEM}]},
        "contents": contents,
        "generationConfig": {
            "maxOutputTokens": MAX_OUTPUT_TOKENS,
            "temperature": 0.7,
        },
    }

    try:
        with httpx.Client(timeout=REQUEST_TIMEOUT_S) as client:
            response = client.post(url, params=params, json=payload)
    except httpx.TimeoutException as exc:
        raise AiError("Payra AI timed out. Check your internet and try again.") from exc
    except httpx.HTTPError as exc:
        raise AiError("Could not reach Gemini. Check your internet connection.") from exc

    if response.status_code >= 400:
        raise _classify_http_error(response.status_code, response.text)

    try:
        data = response.json()
    except json.JSONDecodeError as exc:
        raise AiError("Unexpected response from Gemini.") from exc

    # Blocked / empty
    prompt_feedback = data.get("promptFeedback") or {}
    if prompt_feedback.get("blockReason"):
        raise AiError("That question was blocked by Gemini safety filters. Try rephrasing.")

    candidates = data.get("candidates") or []
    if not candidates:
        raise AiError("Gemini returned no answer. Try a shorter question.")

    parts = ((candidates[0] or {}).get("content") or {}).get("parts") or []
    chunks = [str(p.get("text") or "") for p in parts if isinstance(p, dict)]
    answer = "".join(chunks).strip()
    if not answer:
        raise AiError("Gemini returned an empty answer. Try again.")
    return answer
