import { useEffect, useState } from "react";
import Plot from "react-plotly.js";
import { fetchBuffett } from "../api.js";
import Metric from "./Metric.jsx";

const ZONE_FILL = {
  Undervalued: "rgba(34, 197, 94, 0.12)",
  "Fair Value": "rgba(59, 130, 246, 0.12)",
  Overvalued: "rgba(251, 146, 60, 0.12)",
  Extreme: "rgba(239, 68, 68, 0.12)",
};

const today = () => new Date().toISOString().slice(0, 10);

export default function BuffettTab({ refreshKey }) {
  const [start, setStart] = useState("2000-01-01");
  const [end, setEnd] = useState(today());
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchBuffett(start, end)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && (setError(e.message), setData(null)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [start, end, refreshKey]);

  return (
    <div>
      <div className="controls">
        <div className="field">
          <label>Start</label>
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div className="field">
          <label>End</label>
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
      </div>

      {loading && <div className="loading">Loading Buffett Indicator data…</div>}
      {error && <div className="error">{error}</div>}

      {data && !loading && (
        <>
          <div className="metrics">
            <Metric label="Buffett Indicator" value={`${data.current.buffett_indicator}%`} />
            <Metric label="Valuation Zone" value={data.current.zone} />
            <Metric label="Total Market Cap" value={`$${data.current.market_cap_trn}T`} />
            <Metric label="US GDP" value={`$${data.current.gdp_trn}T`} />
          </div>

          <div className="card">
            <BuffettChart series={data.series} zones={data.zones} />
          </div>

          <div className="subhead">Average Forward S&P 500 Returns by Zone</div>
          <p className="caption">
            What the market did after each valuation level — blank = not enough history yet.
          </p>
          <ZoneSummaryTable rows={data.zone_summary} />
        </>
      )}
    </div>
  );
}

function BuffettChart({ series, zones }) {
  const x = series.map((r) => r.date);
  const bi = series.map((r) => r.buffett_indicator);
  const sp = series.map((r) => r.sp500);
  const maxVal = Math.max(...bi) * 1.15;

  // Zone shading as horizontal rectangles spanning the full x-range (paper xref).
  const shapes = Object.entries(zones).map(([name, [low, high]]) => {
    const top = high == null ? maxVal : Math.min(high, maxVal);
    return {
      type: "rect",
      xref: "paper",
      x0: 0,
      x1: 1,
      yref: "y",
      y0: low,
      y1: top,
      fillcolor: ZONE_FILL[name],
      line: { width: 0 },
      layer: "below",
    };
  });

  const annotations = Object.entries(zones)
    .filter(([, [low]]) => low < maxVal)
    .map(([name, [low, high]]) => {
      const top = high == null ? maxVal : Math.min(high, maxVal);
      return {
        xref: "paper",
        x: 0.02,
        y: (low + top) / 2,
        text: name,
        showarrow: false,
        font: { size: 11, color: "gray" },
      };
    });

  return (
    <Plot
      data={[
        {
          x,
          y: sp,
          name: "S&P 500",
          yaxis: "y2",
          line: { color: "rgba(80,80,80,0.45)", width: 1.5, dash: "dot" },
        },
        {
          x,
          y: bi,
          name: "Buffett Indicator (%)",
          line: { color: "#e63946", width: 2.5 },
          fill: "tozeroy",
          fillcolor: "rgba(230,57,70,0.07)",
        },
      ]}
      layout={{
        title: "Buffett Indicator vs S&P 500",
        hovermode: "x unified",
        legend: { orientation: "h", y: 1.08 },
        height: 480,
        margin: { l: 50, r: 50, t: 50, b: 30 },
        shapes,
        annotations,
        yaxis: { title: "Buffett Indicator (%)", range: [0, maxVal] },
        yaxis2: { title: "S&P 500", overlaying: "y", side: "right", showgrid: false },
      }}
      useResizeHandler
      style={{ width: "100%" }}
      config={{ displayModeBar: false, responsive: true }}
    />
  );
}

const FWD_LABELS = ["1Y", "2Y", "3Y", "5Y"];

function ZoneSummaryTable({ rows }) {
  if (!rows || rows.length === 0) return <p className="caption">No data.</p>;
  return (
    <table>
      <thead>
        <tr>
          <th>Zone</th>
          {FWD_LABELS.map((l) => (
            <th key={l}>{l} avg %</th>
          ))}
          {FWD_LABELS.map((l) => (
            <th key={`${l}n`}>{l} n</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.zone}>
            <td>{r.zone}</td>
            {FWD_LABELS.map((l) => (
              <td key={l}>{fmt(r[`fwd_${l}_mean`])}</td>
            ))}
            {FWD_LABELS.map((l) => (
              <td key={`${l}n`}>{fmt(r[`fwd_${l}_count`], 0)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function fmt(v, digits = 1) {
  return v == null ? "—" : v.toFixed(digits);
}
