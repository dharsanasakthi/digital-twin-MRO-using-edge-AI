const HEALTH_COLORS = {
  Healthy: '#22c55e',
  Warning: '#f59e0b',
  Critical: '#ef4444',
  default: '#60a5fa',
};

const buildEngineMetrics = (sensorValues, prediction, index) => {
  const metrics = [
    { label: 'Engine Number', value: `Engine ${index + 1}` },
    { label: 'Temperature', value: `${Number(sensorValues?.temperature?.value || 0).toFixed(1)} °C` },
    { label: 'Pressure', value: `${Number(sensorValues?.pressure?.value || 0).toFixed(1)} psi` },
    { label: 'Fuel Flow', value: `${Number(sensorValues?.fuelFlow?.value || 0).toFixed(1)} kg/h` },
    { label: 'Fan Speed', value: `${Number(sensorValues?.fanSpeed?.value || 0).toFixed(0)} RPM` },
    { label: 'Core Speed', value: `${Number(sensorValues?.coreSpeed?.value || 0).toFixed(0)} RPM` },
    { label: 'Oil Temperature', value: `${Number(sensorValues?.oilTemperature?.value || 0).toFixed(1)} °C` },
    { label: 'Vibration', value: `${Number(sensorValues?.vibration?.value || 0).toFixed(2)} mm/s` },
    { label: 'Air Flow', value: `${Number(sensorValues?.airFlow?.value || 0).toFixed(1)} kg/s` },
    { label: 'Component Health', value: prediction?.health_status || 'Awaiting analysis' },
    { label: 'Remaining Useful Life', value: `${Number(prediction?.predicted_rul || 0).toFixed(1)} cycles` },
    { label: 'Failure Probability', value: `${Number((prediction?.failure_probability || 0) * 100).toFixed(0)}%` },
  ];

  return metrics;
};

function EngineDetailPanel({ engine, color, sensorValues, prediction }) {
  const metrics = buildEngineMetrics(sensorValues, prediction, engine.index);

  return (
    <aside className="engine-detail-panel glass" style={{ borderTop: `4px solid ${color}` }}>
      <div className="engine-detail-header">
        <div>
          <p className="section-kicker">Engine Monitor</p>
          <h3>{engine.label}</h3>
        </div>
        <span className="engine-dot" style={{ background: color }} />
      </div>

      <div className="engine-detail-list">
        {metrics.map((metric) => (
          <div key={metric.label} className="engine-detail-item">
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
          </div>
        ))}
      </div>
    </aside>
  );
}

export default function AircraftDigitalTwinPanel({ healthStatus, sensorValues, prediction, aircraftInfo, selectedEngine, onSelectEngine }) {
  const color = HEALTH_COLORS[healthStatus] || HEALTH_COLORS.default;
  const engineList = [
    { id: 'Engine 1', label: 'Engine 1', index: 0 },
    { id: 'Engine 2', label: 'Engine 2', index: 1 },
  ];

  const activeEngine = engineList.find((engine) => engine.id === selectedEngine) || engineList[0];

  return (
    <section className="digital-twin-shell glass">
      <div className="digital-twin-header">
        <div>
          <p className="section-kicker">Aircraft Digital Twin</p>
          <h2>Engine Health Visualization</h2>
        </div>
        <div className="digital-status-badge" style={{ background: `${color}18`, color }}>
          {healthStatus}
        </div>
      </div>

      <div className="digital-twin-layout">
        <div className="digital-twin-visual">
          <svg viewBox="0 0 760 260" className="digital-twin-svg" role="img" aria-label="Aircraft digital twin diagram">
            <defs>
              <linearGradient id="aircraftBody" x1="0%" x2="100%" y1="0%" y2="0%">
                <stop offset="0%" stopColor="#dfeafc" />
                <stop offset="100%" stopColor="#bfd6ff" />
              </linearGradient>
              <filter id="engineGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="8" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g>
              <path d="M100 130 L300 130 Q335 112 358 130 L520 130 L575 102 L610 102 L640 118 L640 142 L610 156 L575 156 L520 130 L358 130 Q335 148 300 130 L100 130 Z" fill="url(#aircraftBody)" stroke="rgba(15,23,42,0.18)" strokeWidth="2" />
              <path d="M500 130 L540 80 L564 80 L528 130 Z" fill="#dfeefe" stroke="rgba(15,23,42,0.18)" strokeWidth="2" />
              <path d="M500 130 L540 180 L564 180 L528 130 Z" fill="#dfeefe" stroke="rgba(15,23,42,0.18)" strokeWidth="2" />
              <path d="M300 130 L260 74 L220 74 L246 130 Z" fill="#dfeefe" stroke="rgba(15,23,42,0.18)" strokeWidth="2" />
              <path d="M300 130 L260 186 L220 186 L246 130 Z" fill="#dfeefe" stroke="rgba(15,23,42,0.18)" strokeWidth="2" />
              <path d="M145 130 L110 120 L86 130 L110 140 Z" fill="#cfe0ff" stroke="rgba(15,23,42,0.18)" strokeWidth="2" />
              <path d="M485 130 L554 100 L620 110 L610 130 L620 150 L554 160 Z" fill="#cfe0ff" stroke="rgba(15,23,42,0.18)" strokeWidth="2" />
              <circle cx="210" cy="130" r="26" fill="#edf4ff" stroke="rgba(15,23,42,0.2)" strokeWidth="2" />
              <circle cx="210" cy="130" r="16" fill="#f5f9ff" stroke="rgba(15,23,42,0.18)" strokeWidth="2" />
            </g>

            {engineList.map((engine) => {
              const isSelected = activeEngine.id === engine.id;
              const glowColor = isSelected ? color : '#94a3b8';

              return (
                <g
                  key={engine.id}
                  className="engine-visual-group"
                  onClick={() => onSelectEngine(engine.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelectEngine(engine.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={engine.id === 'Engine 1' ? 178 : 510}
                    y="106"
                    width="56"
                    height="48"
                    rx="14"
                    fill={isSelected ? glowColor : '#e2e8f0'}
                    opacity={isSelected ? 0.8 : 0.6}
                    filter={isSelected ? 'url(#engineGlow)' : 'none'}
                  />
                  <rect
                    x={engine.id === 'Engine 1' ? 188 : 520}
                    y="116"
                    width="36"
                    height="28"
                    rx="9"
                    fill={isSelected ? '#f8fafc' : '#cbd5e1'}
                    stroke={isSelected ? glowColor : 'rgba(15,23,42,0.25)'}
                    strokeWidth="2"
                    className={isSelected ? `engine-core engine-core-${healthStatus}` : 'engine-core'}
                  />
                  <text x={engine.id === 'Engine 1' ? 206 : 538} y="110" textAnchor="middle" fontSize="10" fontWeight="700" fill={isSelected ? '#0f172a' : '#475569'}>
                    {engine.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <EngineDetailPanel engine={activeEngine} color={color} sensorValues={sensorValues} prediction={prediction} />
      </div>
    </section>
  );
}
