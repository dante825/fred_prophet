"""
Buffett Indicator endpoints.

Note how thin these handlers are: they parse query params, call the SAME core/
functions the Streamlit UI used to call, and serialize. This is the payoff of the
"keep core/ sacred" rule — the business logic moved here with zero changes.
"""
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from api.serializers import df_to_records, df_with_index_to_records
from core.buffett import ZONES, current_level, historical_context, zone_summary

router = APIRouter(prefix="/api/buffett", tags=["buffett"])


@router.get("")
def get_buffett(
    start: str = Query("2000-01-01"),
    end: Optional[str] = Query(None),
):
    """
    Everything the Buffett tab needs in one payload:
      - current: latest reading + zone (summary cards)
      - series:  time series for the chart
      - zones:   zone thresholds for shading
      - zone_summary: average forward S&P returns by zone (the table)
    """
    df = historical_context(start, end)
    if df.empty:
        raise HTTPException(status_code=404, detail="No data for this date range.")

    summary = zone_summary(df).reset_index()

    return {
        "current": current_level(df),
        "series": df_to_records(
            df[["buffett_indicator", "sp500", "market_cap_trn", "gdp_trn", "zone"]]
        ),
        "zones": {name: [low, _json_high(high)] for name, (low, high) in ZONES.items()},
        "zone_summary": df_with_index_to_records(
            summary.set_index("zone"), index_key="zone"
        ),
    }


def _json_high(high: float):
    """float('inf') isn't valid JSON — represent an open-ended zone as null."""
    return None if high == float("inf") else high
