"""
DataFrame -> JSON helpers.

core/ speaks pandas; HTTP speaks JSON. This module is the single boundary that
translates between them, so core/ stays free of any web concerns. The two things
that bite you converting pandas to JSON live here:

  1. A DatetimeIndex isn't a column — it has to be lifted out and ISO-formatted.
  2. NaN / inf are valid floats to pandas but illegal in strict JSON. We map them
     to null so the frontend gets clean `null`s instead of `NaN` parse errors.
"""
from typing import Any, Dict, List

import numpy as np
import pandas as pd


def _clean(value: Any) -> Any:
    """Convert a single cell to a JSON-safe value (NaN/inf -> None)."""
    if isinstance(value, float) and (np.isnan(value) or np.isinf(value)):
        return None
    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.floating,)):
        return None if (np.isnan(value) or np.isinf(value)) else float(value)
    return value


def df_to_records(df: pd.DataFrame, date_key: str = "date") -> List[Dict[str, Any]]:
    """
    Turn a date-indexed DataFrame into a list of JSON-safe row dicts.
    The index becomes `date_key` (ISO-8601 string); NaN/inf become null.
    """
    out: List[Dict[str, Any]] = []
    for idx, row in df.iterrows():
        record: Dict[str, Any] = {date_key: _format_index(idx)}
        for col, val in row.items():
            record[str(col)] = _clean(val)
        out.append(record)
    return out


def _format_index(idx: Any) -> str:
    """Format an index label as an ISO date string."""
    if isinstance(idx, pd.Timestamp):
        return idx.date().isoformat()
    return str(idx)


def df_with_index_to_records(df: pd.DataFrame, index_key: str) -> List[Dict[str, Any]]:
    """
    Like df_to_records but for non-datetime indexes (e.g. zone names), keeping
    the index label as-is under `index_key`.
    """
    out: List[Dict[str, Any]] = []
    for idx, row in df.iterrows():
        record: Dict[str, Any] = {index_key: str(idx)}
        for col, val in row.items():
            record[str(col)] = _clean(val)
        out.append(record)
    return out
