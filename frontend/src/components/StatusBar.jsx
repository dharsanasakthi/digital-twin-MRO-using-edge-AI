export default function StatusBar({ value, threshold, label }) {
  const safeValue = Math.max(0, Math.min(value, 100));

  return (
    <div className="glass toolbar-card">
      <div className="toolbar-header">
        <span className="tiny-label">{label}</span>
        <span className="toolbar-value">{safeValue.toFixed(0)}%</span>
      </div>
      <div className="progress-shell">
        <div className="progress-fill" style={{ width: `${safeValue}%` }} />
      </div>
      <div className="threshold-row">
        <span>0</span>
        <span>{threshold}</span>
        <span>100</span>
      </div>
    </div>
  );
}
