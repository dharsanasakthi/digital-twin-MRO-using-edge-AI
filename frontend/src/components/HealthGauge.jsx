const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export default function HealthGauge({ rul, healthStatus }) {
  const normalized = clamp((rul / 200) * 100, 0, 100);
  const gaugeValue = Math.max(normalized, 0);

  const statusColors = {
    Healthy: '#22c55e',
    Warning: '#f59e0b',
    Critical: '#ef4444',
  };

  const statusColor = statusColors[healthStatus] || '#60a5fa';

  return (
    <div className="gauge-panel glass">
      <div className="gauge-wrap">
        <div
          className="gauge-ring"
          style={{
            '--gauge-value': `${gaugeValue}%`,
            '--gauge-color': statusColor,
          }}
        >
          <div className="gauge-inner">
            <span className="gauge-label">RUL</span>
            <strong>{Number(rul).toFixed(0)}</strong>
          </div>
        </div>
      </div>
      <div className="gauge-meta">
        <span className="tiny-label">Engine Status</span>
        <div className="status-pill" style={{ background: statusColor }}>
          {healthStatus}
        </div>
      </div>
    </div>
  );
}
