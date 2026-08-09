"""
Disk-backed cache for external data pulls (FRED, yfinance).

Pure Python — no web/framework imports — so it lives in core/ alongside the
business logic it serves. Fetched Series/DataFrames are written to parquet on
disk and re-read while still fresh, so repeat requests skip the network and
survive process restarts (unlike an in-memory lru_cache, which is per-process
and dies on every deploy).

TTL rationale: the Buffett Indicator is quarterly and the S&P history only ever
appends, so a TTL measured in hours is almost always correct while still
picking up new observations within a day.
"""
import hashlib
import os
import re
import time
from pathlib import Path
from typing import Callable, Optional

import pandas as pd

# One day. Override with FRED_PROPHET_CACHE_TTL (seconds).
DEFAULT_TTL = int(os.getenv("FRED_PROPHET_CACHE_TTL", 60 * 60 * 24))

# Cache lives under the repo by default; override with FRED_PROPHET_CACHE_DIR.
CACHE_DIR = Path(
    os.getenv(
        "FRED_PROPHET_CACHE_DIR",
        Path(__file__).resolve().parent.parent / "data" / "cache",
    )
)


def _cache_path(prefix: str, key: str) -> Path:
    """Build a filesystem-safe, collision-resistant parquet path for a cache key.

    The readable slug helps when eyeballing the cache dir; the hash guarantees
    uniqueness even after the slug is truncated or sanitised (e.g. "^GSPC").
    """
    slug = re.sub(r"[^A-Za-z0-9]+", "-", key).strip("-")[:40]
    digest = hashlib.md5(key.encode()).hexdigest()[:10]
    return CACHE_DIR / f"{prefix}_{slug}_{digest}.parquet"


def _is_fresh(path: Path, ttl: int) -> bool:
    return path.exists() and (time.time() - path.stat().st_mtime) < ttl


def cached_frame(
    prefix: str,
    key: str,
    loader: Callable[[], pd.DataFrame],
    ttl: int = DEFAULT_TTL,
) -> pd.DataFrame:
    """Return a cached DataFrame for `key`, calling `loader()` on miss/stale."""
    path = _cache_path(prefix, key)
    if _is_fresh(path, ttl):
        return pd.read_parquet(path)

    df = loader()
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    df.to_parquet(path)
    return df


def cached_series(
    prefix: str,
    key: str,
    loader: Callable[[], pd.Series],
    ttl: int = DEFAULT_TTL,
) -> pd.Series:
    """Return a cached Series for `key`, calling `loader()` on miss/stale.

    parquet only stores frames, so the Series is written as a single-column
    frame and reconstructed with iloc[:, 0] — which preserves both the Series
    name and the DatetimeIndex via pyarrow's pandas metadata.
    """
    path = _cache_path(prefix, key)
    if _is_fresh(path, ttl):
        return pd.read_parquet(path).iloc[:, 0]

    s = loader()
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    col = s.name if s.name is not None else "value"
    s.to_frame(name=col).to_parquet(path)
    return s


def clear_cache(prefix: Optional[str] = None) -> int:
    """Delete cached parquet files and return how many were removed.

    Pass a `prefix` ("fred" or "stock") to clear just that source; omit it to
    wipe the whole cache. Use this to force a refresh before the TTL expires —
    e.g. right after a quarterly GDP release. Missing cache dir is a no-op.
    """
    if not CACHE_DIR.exists():
        return 0

    pattern = f"{prefix}_*.parquet" if prefix else "*.parquet"
    removed = 0
    for path in CACHE_DIR.glob(pattern):
        path.unlink()
        removed += 1
    return removed
