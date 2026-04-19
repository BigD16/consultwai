from dataclasses import dataclass
from typing import Any

import httpx
from fastapi import HTTPException

from app.core.config import settings


@dataclass
class ModelUsage:
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int


@dataclass
class ModelResponse:
    content: str
    usage: ModelUsage


def estimate_text_tokens(text: str) -> int:
    stripped = text.strip()
    if not stripped:
        return 0
    return max(1, len(stripped) // 4)


def _build_headers() -> dict[str, str]:
    if not settings.LLM_API_KEY:
        return {}
    return {"Authorization": f"Bearer {settings.LLM_API_KEY}"}


def _extract_usage(data: Any, content: str, user_content: str) -> ModelUsage:
    usage = data.get("usage") if isinstance(data, dict) else None
    if isinstance(usage, dict):
        prompt_tokens = int(usage.get("prompt_tokens") or estimate_text_tokens(user_content))
        completion_tokens = int(
            usage.get("completion_tokens") or estimate_text_tokens(content)
        )
        total_tokens = int(usage.get("total_tokens") or (prompt_tokens + completion_tokens))
        return ModelUsage(
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=total_tokens,
        )
    prompt_tokens = estimate_text_tokens(user_content)
    completion_tokens = estimate_text_tokens(content)
    return ModelUsage(
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        total_tokens=prompt_tokens + completion_tokens,
    )


def _extract_content(data: Any) -> str:
    try:
        message = data["choices"][0]["message"]
    except (KeyError, IndexError, TypeError) as exc:
        raise HTTPException(
            status_code=502,
            detail="Unexpected response format from model service.",
        ) from exc

    content = message.get("content")
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        text_parts: list[str] = []
        for item in content:
            if not isinstance(item, dict):
                continue
            if item.get("type") in {"text", "output_text"} and item.get("text"):
                text_parts.append(str(item["text"]).strip())
        return "\n".join(part for part in text_parts if part).strip()
    return ""


async def call_model(
    system_prompt: str,
    user_content: str,
    *,
    max_output_tokens: int | None = None,
    reasoning_effort: str = "low",
) -> ModelResponse:
    payload: dict[str, Any] = {
        "model": settings.LLM_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content},
        ],
    }
    if max_output_tokens:
        payload["max_completion_tokens"] = max_output_tokens
    if reasoning_effort:
        payload["reasoning_effort"] = reasoning_effort

    if not settings.LLM_ENDPOINT:
        raise HTTPException(
            status_code=500,
            detail="LLM endpoint is not configured. Set LLM_ENDPOINT in the environment.",
        )

    last_data: Any = None
    async with httpx.AsyncClient(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
        for _ in range(2):
            try:
                response = await client.post(
                    str(settings.LLM_ENDPOINT), json=payload, headers=_build_headers()
                )
            except httpx.HTTPError as exc:
                raise HTTPException(
                    status_code=502,
                    detail=f"Error communicating with model: {exc}",
                ) from exc

            try:
                data: Any = response.json()
            except ValueError as exc:
                raise HTTPException(
                    status_code=502,
                    detail="Invalid response from model service.",
                ) from exc

            if response.is_error:
                detail = data.get("error") if isinstance(data, dict) else response.text
                raise HTTPException(status_code=502, detail=f"Model error: {detail}")

            content = _extract_content(data)
            if content:
                return ModelResponse(
                    content=content,
                    usage=_extract_usage(data, content, user_content),
                )
            last_data = data

    raise HTTPException(
        status_code=502,
        detail=f"Model returned an empty completion: {last_data}",
    )


async def transcribe_audio(
    *,
    file_bytes: bytes,
    file_name: str,
    content_type: str | None = None,
    prompt: str | None = None,
) -> str:
    if not settings.TRANSCRIPTION_ENDPOINT:
        raise HTTPException(
            status_code=500,
            detail="Transcription endpoint is not configured.",
        )

    files: list[tuple[str, tuple[Any, ...]]] = [
        (
            "file",
            (
                file_name or "audio.webm",
                file_bytes,
                content_type or "application/octet-stream",
            ),
        ),
        ("model", (None, settings.TRANSCRIPTION_MODEL)),
    ]
    if prompt:
        files.append(("prompt", (None, prompt)))

    async with httpx.AsyncClient(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
        try:
            response = await client.post(
                str(settings.TRANSCRIPTION_ENDPOINT),
                files=files,
                headers=_build_headers(),
            )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=502,
                detail=f"Error communicating with transcription service: {exc}",
            ) from exc

    try:
        data: Any = response.json()
    except ValueError as exc:
        raise HTTPException(
            status_code=502,
            detail="Invalid response from transcription service.",
        ) from exc

    if response.is_error:
        detail = data.get("error") if isinstance(data, dict) else response.text
        raise HTTPException(status_code=502, detail=f"Transcription error: {detail}")

    if isinstance(data, dict):
        text = data.get("text")
        if isinstance(text, str) and text.strip():
            return text.strip()
    if isinstance(data, str) and data.strip():
        return data.strip()

    raise HTTPException(
        status_code=502,
        detail="Transcription service returned no transcript text.",
    )
