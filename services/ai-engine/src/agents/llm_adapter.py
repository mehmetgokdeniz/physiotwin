"""Hybrid LLM provider adapter (Gemini API primary + local Ollama fallback)."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

ProviderName = Literal["gemini", "ollama"]


@dataclass(frozen=True)
class LlmCompletion:
    provider: ProviderName
    content: str
    used_fallback: bool


def generate_with_fallback(
    prompt: str,
    *,
    primary_provider: ProviderName,
    gemini_call: Callable[[str], str],
    ollama_call: Callable[[str], str],
) -> LlmCompletion:
    """Invoke configured primary LLM provider; route transparently to fallback on failure."""
    order: tuple[ProviderName, ProviderName] = (
        ("gemini", "ollama") if primary_provider == "gemini" else ("ollama", "gemini")
    )
    handlers: dict[ProviderName, Callable[[str], str]] = {
        "gemini": gemini_call,
        "ollama": ollama_call,
    }

    last_error: Exception | None = None
    for idx, provider in enumerate(order):
        try:
            text = handlers[provider](prompt)
            return LlmCompletion(
                provider=provider,
                content=text,
                used_fallback=idx > 0,
            )
        except Exception as exc:  # noqa: BLE001 — intentional failover boundary
            last_error = exc
            continue

    raise RuntimeError(f"All LLM providers unavailable: {last_error}")
