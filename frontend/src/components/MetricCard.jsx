export default function MetricCard({ label, value, tone = 'default', icon, accentText = false }) {
  const tones = {
    Healthy: { color: '#22c55e', background: 'rgba(34, 197, 94, 0.08)' },
    Warning: { color: '#f59e0b', background: 'rgba(245, 158, 11, 0.08)' },
    Critical: { color: '#ef4444', background: 'rgba(239, 68, 68, 0.08)' },
    default: { color: '#1d4ed8', background: 'rgba(96, 165, 250, 0.08)' },
  };

  const style = tones[tone] || tones.default;

  return (
    <div className="glass metric-card">
      <div className="card-header">
        <span className="tiny-label">{label}</span>
        {icon && <span className="metric-icon">{icon}</span>}
      </div>
      <div className="metric-value" style={accentText ? { color: style.color } : undefined}>
        {value}
      </div>
      <div className="metric-badge" style={{ color: style.color, background: style.background }}>
        {tone === 'default' ? 'Live' : tone}
      </div>
    </div>
  );
}
