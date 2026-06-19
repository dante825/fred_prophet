import { useState } from "react";
import BuffettTab from "./components/BuffettTab.jsx";
import TechTab from "./components/TechTab.jsx";

export default function App() {
  const [tab, setTab] = useState("buffett");

  return (
    <div className="app">
      <h1 className="title">📈 fred_prophet</h1>
      <p className="caption">Federal Reserve data meets market analysis</p>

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

      {tab === "buffett" ? <BuffettTab /> : <TechTab />}
    </div>
  );
}
