from __future__ import annotations

from collections import defaultdict, deque
from collections.abc import Hashable
from dataclasses import dataclass
from threading import Lock
from time import time

from fastapi import HTTPException, Request, status


@dataclass(frozen=True)
class RateLimitConfig:
    scope: str
    limit: int
    window_seconds: int


_attempts: dict[tuple[str, str], deque[float]] = defaultdict(deque)
_lock = Lock()


def _get_client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def enforce_rate_limit(
    request: Request,
    *,
    config: RateLimitConfig,
    identifier: Hashable | None = None,
) -> None:
    key = f"{_get_client_ip(request)}:{identifier or 'anonymous'}"
    bucket_key = (config.scope, key)
    now = time()
    window_start = now - config.window_seconds

    with _lock:
        entries = _attempts[bucket_key]
        while entries and entries[0] < window_start:
            entries.popleft()
        if len(entries) >= config.limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many authentication attempts. Please try again later.",
            )
        entries.append(now)
