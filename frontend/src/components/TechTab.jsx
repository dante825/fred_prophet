import { useEffect, useState } from "react";
import Plot from "react-plotly.js";
import { fetchStock } from "../api.js";
import Metric from "./Metric.jsx";

const today = () => new Date().toISOString().slice(0, 10);

export default function TechTab({ refreshKey }) {
  const [ticker, setTicker] = useState("AAPL");
  const [start, setStart] = useState("2020-01-01");
  const [end, setEnd] = useState(today());
  const [showSma, setShowSma] = useState(true);
  const [showEma, setShowEma] = useState(false);
  const [showBb, setShowBb] = useState(true);

  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Re-fetch only when the data inputs change — overlay toggles are pure
  // client-side re-renders and must NOT hit the API.
  useEffect(() => {
    const t = ticker.trim().toUpperCase();
    if (!t) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchStock(t, start, end)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && (setError(e.message), setData(null)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [ticker, start, end, refreshKey]);

  return (
    <div>
      <div className="controls">
        <div className="field">
          <label>Ticker</label>
          <input
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            style={{ width: 90, textTransform: "uppercase" }}
          />
        </div>
        <div className="field">
          <label>Start</label>
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div className="field">
          <label>End</label>
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
        <label className="checkbox">
          <input type="checkbox" checked={showSma} onChange={(e) => setShowSma(e.target.checked)} />
          SMA (50 / 200)
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={showEma} onChange={(e) => setShowEma(e.target.checked)} />
          EMA (12 / 26)
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={showBb} onChange={(e) => setShowBb(e.target.checked)} />
          Bollinger Bands
        </label>
      </div>

      {loading && <div className="loading">Loading {ticker.toUpperCase()}…</div>}
      {error && <div className="error">{error}</div>}

      {data && !loading && (
        <>
          <div className="metrics">
            <Metric
              label="Last Close"
              value={`$${data.metrics.last_close.toFixed(2)}`}
              delta={data.metrics.change_pct}
            />
            <Metric label="RSI (14)" value={data.metrics.rsi.toFixed(1)} />
            <Metric label="MACD" value={data.metrics.macd.toFixed(2)} />
            <Metric
              label="SMA 200"
              value={data.metrics.sma_200 == null ? "—" : `$${data.metrics.sma_200.toFixed(2)}`}
            />
          </div>

          <div className="card">
            <StockChart
              series={data.series}
              ticker={data.ticker}
              showSma={showSma}
              showEma={showEma}
              showBb={showBb}
            />
          </div>
        </>
      )}
    </div>
  );
}

function StockChart({ series, ticker, showSma, showEma, showBb }) {
  const x = series.map((r) => r.date);
  const col = (k) => series.map((r) => r[k]);

  const traces = [];

  // ── Row 1: Price + overlays ──
  if (showBb) {
    traces.push(
      { x, y: col("BB_upper"), name: "BB Upper", line: { color: "rgba(100,100,200,0.35)", width: 1 }, showlegend: false },
      { x, y: col("BB_lower"), name: "Bollinger Bands", line: { color: "rgba(100,100,200,0.35)", width: 1 }, fill: "tonexty", fillcolor: "rgba(100,100,200,0.06)" },
      { x, y: col("BB_mid"), name: "BB Mid", line: { color: "rgba(100,100,200,0.45)", width: 1, dash: "dot" }, showlegend: false }
    );
  }
  traces.push({ x, y: col("Close"), name: "Close", line: { color: "#1d3557", width: 2 } });
  if (showSma) {
    traces.push(
      { x, y: col("SMA_50"), name: "SMA 50", line: { color: "#e9c46a", width: 1.5 } },
      { x, y: col("SMA_200"), name: "SMA 200", line: { color: "#f4a261", width: 1.5 } }
    );
  }
  if (showEma) {
    traces.push(
      { x, y: col("EMA_12"), name: "EMA 12", line: { color: "#2a9d8f", width: 1.5, dash: "dot" } },
      { x, y: col("EMA_26"), name: "EMA 26", line: { color: "#264653", width: 1.5, dash: "dot" } }
    );
  }

  // ── Row 2: MACD ──
  const hist = col("MACD_hist");
  traces.push(
    { x, y: hist, type: "bar", name: "Histogram", showlegend: false, yaxis: "y2", xaxis: "x2", marker: { color: hist.map((v) => (v >= 0 ? "#2a9d8f" : "#e63946")) } },
    { x, y: col("MACD"), name: "MACD", yaxis: "y2", xaxis: "x2", line: { color: "#e63946", width: 1.5 } },
    { x, y: col("MACD_signal"), name: "Signal", yaxis: "y2", xaxis: "x2", line: { color: "#457b9d", width: 1.5 } }
  );

  // ── Row 3: RSI ──
  traces.push({ x, y: col("RSI"), name: "RSI", yaxis: "y3", xaxis: "x3", line: { color: "#6a4c93", width: 1.5 } });

  return (
    <Plot
      data={traces}
      layout={{
        title: `${ticker} — Price & Indicators`,
        height: 720,
        hovermode: "x unified",
        legend: { orientation: "h", y: 1.04 },
        margin: { l: 50, r: 20, t: 60, b: 30 },
        barmode: "relative",
        // Three stacked panels sharing the x-axis via matching x-domains.
        grid: { rows: 3, columns: 1, pattern: "independent" },
        xaxis: { anchor: "y", domain: [0, 1], matches: "x3", showticklabels: false },
        xaxis2: { anchor: "y2", domain: [0, 1], matches: "x3", showticklabels: false },
        xaxis3: { anchor: "y3", domain: [0, 1] },
        yaxis: { domain: [0.42, 1], title: "Price ($)" },
        yaxis2: { domain: [0.22, 0.40], title: "MACD" },
        yaxis3: { domain: [0, 0.20], title: "RSI", range: [0, 100] },
        shapes: [
          { type: "line", xref: "paper", x0: 0, x1: 1, yref: "y3", y0: 70, y1: 70, line: { color: "rgba(230,57,70,0.5)", dash: "dash", width: 1 } },
          { type: "line", xref: "paper", x0: 0, x1: 1, yref: "y3", y0: 30, y1: 30, line: { color: "rgba(42,157,143,0.5)", dash: "dash", width: 1 } },
          { type: "rect", xref: "paper", x0: 0, x1: 1, yref: "y3", y0: 70, y1: 100, fillcolor: "rgba(230,57,70,0.05)", line: { width: 0 }, layer: "below" },
          { type: "rect", xref: "paper", x0: 0, x1: 1, yref: "y3", y0: 0, y1: 30, fillcolor: "rgba(42,157,143,0.05)", line: { width: 0 }, layer: "below" },
        ],
      }}
      useResizeHandler
      style={{ width: "100%" }}
      config={{ displayModeBar: false, responsive: true }}
    />
  );
}
