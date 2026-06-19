"""Technical-indicator endpoints for any ticker."""
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from api.serializers import df_to_records
from core.indicators import add_indicators, fetch_stock

router = APIRouter(prefix="/api/stocks", tags=["stocks"])

# Columns the frontend chart consumes — Open/High/Low/Volume are dropped to keep
# the payload small (the chart only plots Close + indicators).
_CHART_COLUMNS = [
    "Close",
    "SMA_50", "SMA_200",
    "EMA_12", "EMA_26",
    "MACD", "MACD_signal", "MACD_hist",
    "RSI",
    "BB_upper", "BB_mid", "BB_lower",
]


@router.get("/{ticker}")
def get_stock(
    ticker: str,
    start: str = Query("2020-01-01"),
    end: Optional[str] = Query(None),
):
    df = fetch_stock(ticker, start=start, end=end)
    if df.empty:
        raise HTTPException(
            status_code=404,
            detail=f"No data for '{ticker}'. Check the ticker and date range.",
        )

    df = add_indicators(df)
    latest = df["Close"].iloc[-1]
    prev = df["Close"].iloc[-2] if len(df) > 1 else latest

    return {
        "ticker": ticker.upper(),
        "metrics": {
            "last_close": round(float(latest), 2),
            "change_pct": round(float((latest - prev) / prev * 100), 2) if prev else 0.0,
            "rsi": round(float(df["RSI"].iloc[-1]), 1),
            "macd": round(float(df["MACD"].iloc[-1]), 2),
            "sma_200": round(float(df["SMA_200"].iloc[-1]), 2)
            if df["SMA_200"].notna().any() else None,
        },
        "series": df_to_records(df[_CHART_COLUMNS]),
    }
