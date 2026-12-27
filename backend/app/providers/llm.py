from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

import httpx

from app.config import settings


@dataclass
class LLMRequest:
    system_prompt: str
    user_prompt: str
    temperature: float = 0.3
    max_tokens: int = 900


@dataclass
class LLMResponse:
    content: str
    model: str
    used_external_api: bool = False
    tokens_estimate: int = 0


class LLMProvider(Protocol):
    async def generate(self, request: LLMRequest) -> LLMResponse: ...


class GeminiLLMProvider:
    """Optional Gemini API provider using plain httpx (no heavy SDK dependency)."""

    def __init__(self, api_key: str, model: str = "gemini-2.0-flash") -> None:
        self.api_key = api_key
        self.model = model

    async def generate(self, request: LLMRequest) -> LLMResponse:
        if not self.api_key:
            return LLMResponse(content="", model="aether-local-engine", used_external_api=False)
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
        payload = {
            "system_instruction": {"parts": [{"text": request.system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": request.user_prompt}]}],
            "generationConfig": {
                "temperature": request.temperature,
                "maxOutputTokens": request.max_tokens,
            },
        }
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(url, params={"key": self.api_key}, json=payload)
                resp.raise_for_status()
                data = resp.json()
                text = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                )
                if text:
                    return LLMResponse(
                        content=text.strip(),
                        model=self.model,
                        used_external_api=True,
                        tokens_estimate=len((request.user_prompt + text).split()) * 2,
                    )
        except Exception:
            pass
        return LLMResponse(content="", model="aether-local-engine", used_external_api=False)


def get_llm_provider() -> GeminiLLMProvider:
    return GeminiLLMProvider(api_key=settings.gemini_api_key, model=settings.llm_model)
