export default function SensorValueCard({ label, value, unit, icon }) {
  return (
    <div className="glass sensor-card">
      <div className="sensor-header">
        <span className="sensor-label">{label}</span>
        <span className="sensor-icon">{icon}</span>
      </div>
      <div className="sensor-value">
        {value}
        <span>{unit}</span>
      </div>
    </div>
  );
}
