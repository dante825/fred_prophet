# fred_prophet — Claude Instructions

## Tech Stack Decision

**Current**: FastAPI (backend) + React/Vite (frontend).
Migrated off Streamlit once the UI outgrew it — the `core/` layer carried over unchanged, exactly as the original plan intended.
**History**: the project started on Streamlit to iterate quickly on the data pipeline and indicator logic; that UI has been retired.

## Architecture Rule: Keep `core/` Sacred

Business logic must live in `core/` as plain Python with **zero web/framework imports**
(no FastAPI, no Streamlit). The `api/` layer calls `core/` — never the other way around.

```
fred_prophet/
├── core/                 # Pure Python business logic — no web imports
│   ├── fred.py           # FRED API client and data fetching
│   ├── indicators.py     # SMA, EMA, MACD, RSI, Bollinger Bands
│   └── buffett.py        # Buffett Indicator vs S&P 500 logic
├── api/                  # FastAPI — thin handlers that call core/ and serialize
│   ├── main.py           # App, CORS, router registration
│   ├── serializers.py    # DataFrame -> JSON (the pandas/HTTP boundary)
│   └── routers/          # buffett.py, stocks.py
└── frontend/             # React + Vite — calls the API, no business logic here
    └── src/
```

**Why this matters**: keeping `core/` framework-free is what made the Streamlit→FastAPI
migration cheap — the route handlers in `api/routers/` call the same `core/` functions the
Streamlit UI used to call, with zero changes to `core/`. Keep it that way.

## Project Goals (for context)

1. Pull macroeconomic data from the FRED API (St. Louis Fed)
2. Calculate technical indicators: SMA, EMA, MACD, RSI, Bollinger Bands
3. Compare the Buffett Indicator (Market Cap / GDP) against S&P 500 historical performance
4. Interactive UI: multi-stock comparison, indicator overlays, draggable timeline
