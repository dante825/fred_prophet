export default function Metric({ label, value, delta }) {
  return (
    <div className="metric">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {delta != null && (
        <div className={`delta ${delta >= 0 ? "up" : "down"}`}>
          {delta >= 0 ? "+" : ""}
          {delta.toFixed(2)}%
        </div>
      )}
    </div>
  );
}
