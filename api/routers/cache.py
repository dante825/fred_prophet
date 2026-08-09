"""
Cache-management endpoints.

Thin as ever: the handler validates input and delegates to core.cache — the
invalidation logic itself stays framework-free in core/. Use this to force a
refresh before the TTL expires (e.g. right after a quarterly GDP release).
"""
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from core.cache import clear_cache

router = APIRouter(prefix="/api/cache", tags=["cache"])

# Sources map 1:1 to the prefixes core.cache writes files under.
_SOURCES = {"fred", "stock"}


@router.post("/clear")
def post_clear_cache(source: Optional[str] = Query(None)):
    """
    Delete cached parquet files so the next request refetches from source.

    - No `source`  → clears the entire cache.
    - `source=fred`  → clears only FRED series.
    - `source=stock` → clears only yfinance downloads.
    """
    if source is not None and source not in _SOURCES:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown source '{source}'. Expected one of: {sorted(_SOURCES)}.",
        )

    removed = clear_cache(source)
    return {"source": source or "all", "cleared": removed}
