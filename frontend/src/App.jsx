import { useState } from "react";
import BuffettTab from "./components/BuffettTab.jsx";
import TechTab from "./components/TechTab.jsx";
import { clearCache } from "./api.js";

export default function App() {
  const [tab, setTab] = useState("buffett");

  // Bumping refreshKey re-runs the active tab's data effect. We bump it only
  // after the server cache is cleared, so the refetch pulls fresh data.
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(null);

  async function handleRefresh() {
    setRefreshing(true);
    setRefreshError(null);
    try {
      await clearCache();
      setRefreshKey((k) => k + 1);
    } catch (e) {
      setRefreshError(e.message);
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="app">
      <div className="header">
        <div>
          <h1 className="title">📈 fred_prophet</h1>
          <p className="caption">Federal Reserve data meets market analysis</p>
        </div>
        <div className="refresh">
          <button className="refresh-btn" onClick={handleRefresh} disabled={refreshing}>
            {refreshing ? "Refreshing…" : "↻ Refresh data"}
          </button>
          {refreshError && <span className="refresh-error">{refreshError}</span>}
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${tab === "buffett" ? "active" : ""}`}
          onClick={() => setTab("buffett")}
        >
          📊 Buffett Indicator
        </button>
        <button
          className={`tab ${tab === "tech" ? "active" : ""}`}
          onClick={() => setTab("tech")}
        >
          🕯️ Technical Indicators
        </button>
      </div>

      {tab === "buffett" ? (
        <BuffettTab refreshKey={refreshKey} />
      ) : (
        <TechTab refreshKey={refreshKey} />
      )}
    </div>
  );
}
