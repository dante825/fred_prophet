"""
FastAPI entrypoint for fred_prophet.

Replaces the Streamlit UI as the serving layer. Business logic still lives in
core/ untouched; this app just exposes it over HTTP for the React frontend.

Run:  uvicorn api.main:app --reload
Docs: http://localhost:8000/docs  (auto-generated OpenAPI)
"""
import os
import sys

# Ensure the project root is importable so `core` and `api` resolve regardless
# of where uvicorn is launched from.
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routers import buffett, cache, stocks

app = FastAPI(
    title="fred_prophet API",
    description="Federal Reserve data meets market analysis.",
    version="1.0.0",
)

# The Vite dev server runs on a different origin (5173) than the API (8000),
# so the browser needs CORS permission to call us during development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(buffett.router)
app.include_router(stocks.router)
app.include_router(cache.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
