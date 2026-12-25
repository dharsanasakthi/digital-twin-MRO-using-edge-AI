export default function DigitalTwinStatusCard({ status, lastSync, simulationMode }) {
  const statusColor = {
    Healthy: '#22c55e',
    Warning: '#f59e0b',
    Critical: '#ef4444',
    default: '#60a5fa',
  };

  const tone = statusColor[status] || statusColor.default;

  return (
    <div className="glass panel-card status-panel">
      <div className="panel-header compact">
        <div>
          <p className="section-kicker">System Monitor</p>
          <h3>Digital Twin Status</h3>
        </div>
        <div className="panel-icon green">◎</div>
      </div>

      <div className="status-stack">
        <div className="status-row">
          <span>Status</span>
          <strong className="status-pill" style={{ background: tone }}>{status}</strong>
        </div>
        <div className="status-row">
          <span>Last Sync</span>
          <strong>{lastSync}</strong>
        </div>
        <div className="status-row">
          <span>Simulation Mode</span>
          <strong>{simulationMode}</strong>
        </div>
      </div>
    </div>
  );
}
