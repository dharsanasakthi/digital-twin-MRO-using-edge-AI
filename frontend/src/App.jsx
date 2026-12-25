import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import AircraftDigitalTwinPanel from './components/AircraftDigitalTwinPanel';
import TrendChart from './components/TrendChart';
import { usePrediction } from './hooks/usePrediction';

const PredictionContext = createContext(null);
const navItems = [
  { to: '/', label: 'Dashboard', icon: '🏠', end: true },
  { to: '/digital-twin', label: 'Digital Twin', icon: '✈' },
  { to: '/telemetry', label: 'Live Telemetry', icon: '📈' },
  { to: '/prediction', label: 'AI Prediction', icon: '🤖' },
  { to: '/maintenance', label: 'Maintenance', icon: '🛠' },
  { to: '/settings', label: 'Settings', icon: '⚙' },
];

function useAppPrediction() {
  return useContext(PredictionContext);
}

function getLatestSensors(prediction) {
  const sequence = prediction?.sensor_data?.[0];
  if (!Array.isArray(sequence) || !sequence.length) return null;
  const latest = sequence[sequence.length - 1];
  return {
    temperature: { value: latest[0] ?? 0, unit: '°C' },
    oilTemperature: { value: latest[1] ?? 0, unit: '°C' },
    pressure: { value: latest[8] ?? 0, unit: 'psi' },
    vibration: { value: latest[4] ?? 0, unit: 'mm/s' },
    fuelFlow: { value: latest[12] ?? 0, unit: 'kg/h' },
    fanSpeed: { value: latest[13] ?? 0, unit: 'RPM' },
    coreSpeed: { value: latest[14] ?? 0, unit: 'RPM' },
    airFlow: { value: latest[16] ?? 0, unit: 'kg/s' },
  };
}

function makeTrendData(prediction) {
  const sequence = prediction?.sensor_data?.[0];
  if (!Array.isArray(sequence)) return [];
  return sequence.map((row, index) => ({
    cycle: index + 1,
    temperature: row[0] ?? 0,
    oilTemperature: row[1] ?? 0,
    pressure: row[8] ?? 0,
    vibration: row[4] ?? 0,
    fuelFlow: row[12] ?? 0,
    fanSpeed: row[13] ?? 0,
    coreSpeed: row[14] ?? 0,
  }));
}

function PageHeading({ eyebrow, title, description, actions }) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  );
}

function StateBanner({ loading, error }) {
  if (loading) {
    return <div className="notice loading-notice"><span className="spinner" /> Running aircraft health analysis…</div>;
  }
  if (error) return <div className="notice error-notice" role="alert">{error}</div>;
  return null;
}

function StatusBadge({ value = 'Awaiting analysis' }) {
  const tone = value.toLowerCase();
  return <span className={`status-badge ${tone}`}>{value}</span>;
}

function MetricCard({ label, value, detail, icon, tone = 'blue' }) {
  return (
    <article className={`metric-card tone-${tone}`}>
      <div className="metric-card-top">
        <span className="metric-icon" aria-hidden="true">{icon}</span>
        <span className="metric-label">{label}</span>
      </div>
      <strong className="metric-value">{value}</strong>
      {detail && <span className="metric-detail">{detail}</span>}
    </article>
  );
}

function DashboardPage() {
  const { loading, error, prediction, runPrediction, lastSync, setLastSync } = useAppPrediction();
  const handlePredict = async () => {
    const result = await runPrediction();
    if (result) setLastSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };
  const status = prediction?.health_status || 'Awaiting analysis';
  return (
    <>
      <PageHeading
        eyebrow="Fleet overview"
        title="Aircraft status"
        description="A clear operational summary for the selected aircraft."
        actions={<button className="button button-primary" onClick={handlePredict} disabled={loading}>{loading ? 'Analyzing…' : 'Predict'}</button>}
      />
      <StateBanner loading={loading} error={error} />
      <section className="summary-grid" aria-label="Aircraft summary">
        <MetricCard label="Aircraft status" value="Operational" detail="Aircraft A-320 · Flight AI302" icon="✈" tone="blue" />
        <MetricCard label="Engine health" value={status} detail={prediction?.risk_level ? `${prediction.risk_level} risk` : 'Run a prediction to assess'} icon="◉" tone={status === 'Critical' ? 'red' : status === 'Warning' ? 'orange' : 'green'} />
        <MetricCard label="Remaining useful life" value={prediction ? `${Number(prediction.predicted_rul).toFixed(1)}` : '—'} detail="Cycles" icon="◷" tone="blue" />
        <MetricCard label="Failure risk" value={prediction?.failure_probability != null ? `${(Number(prediction.failure_probability) * 100).toFixed(1)}%` : '—'} detail={prediction?.risk_level || 'Not assessed'} icon="!" tone={prediction?.health_status === 'Critical' ? 'red' : 'orange'} />
        <MetricCard label="Flight status" value="In operation" detail="Live simulation" icon="↗" tone="green" />
        <MetricCard label="Last sync" value={lastSync || '—'} detail={prediction ? 'Most recent analysis' : 'No analysis yet'} icon="⟳" tone="blue" />
      </section>
      <section className="panel dashboard-callout">
        <div className="callout-copy">
          <span className="callout-icon">✈</span>
          <div><p className="eyebrow">Aircraft A-320</p><h2>Engine 1 digital twin</h2><p>Review the aircraft model or run an AI health assessment.</p></div>
        </div>
        <NavLink className="button button-secondary" to="/digital-twin">Open Digital Twin <span aria-hidden="true">→</span></NavLink>
      </section>
    </>
  );
}

function DigitalTwinPage() {
  const { prediction } = useAppPrediction();
  const [selectedEngine, setSelectedEngine] = useState('Engine 1');
  const sensors = getLatestSensors(prediction);
  return (
    <>
      <PageHeading eyebrow="Aircraft visualization" title="Digital Twin" description="Live component view for aircraft A-320 · Engine 1." />
      <div className="twin-page-content">
        <AircraftDigitalTwinPanel
          healthStatus={prediction?.health_status || 'Awaiting analysis'}
          sensorValues={sensors}
          prediction={prediction}
          aircraftInfo={{ aircraftId: 'A-320', aircraftModel: 'A320', engineNumber: 'ENG-1' }}
          selectedEngine={selectedEngine}
          onSelectEngine={setSelectedEngine}
        />
        <div className="twin-footnote">Engine status and sensor readings update after an AI prediction is run.</div>
      </div>
    </>
  );
}

function TelemetryPage() {
  const { prediction } = useAppPrediction();
  const data = useMemo(() => makeTrendData(prediction), [prediction]);
  const charts = [
    { title: 'Temperature trend', dataKey: 'temperature', unit: '°C', color: '#ef7d32' },
    { title: 'Pressure trend', dataKey: 'pressure', unit: 'psi', color: '#2f6bff' },
    { title: 'Fuel flow trend', dataKey: 'fuelFlow', unit: 'kg/h', color: '#13a981' },
    { title: 'Fan speed trend', dataKey: 'fanSpeed', unit: 'RPM', color: '#7563d8' },
    { title: 'Oil temperature trend', dataKey: 'oilTemperature', unit: '°C', color: '#d89a22' },
    { title: 'Vibration trend', dataKey: 'vibration', unit: 'mm/s', color: '#e25c67' },
    { title: 'Core speed trend', dataKey: 'coreSpeed', unit: 'RPM', color: '#2589a6' },
  ];
  return (
    <>
      <PageHeading eyebrow="Engine monitoring" title="Live Telemetry" description="Sensor trends across the latest 30 engine cycles." />
      {data.length ? (
        <section className="telemetry-grid" aria-label="Sensor telemetry charts">
          {charts.map((chart) => <TrendChart key={chart.dataKey} {...chart} data={data} />)}
        </section>
      ) : (
        <div className="panel empty-state"><span className="empty-icon">▥</span><h2>Telemetry is waiting for data</h2><p>Run a prediction to populate the sensor trends from the current engine sequence.</p></div>
      )}
    </>
  );
}

function PredictionPage() {
  const { loading, error, prediction, runPrediction, setLastSync, lastSync } = useAppPrediction();
  const handlePredict = async () => {
    const result = await runPrediction();
    if (result) setLastSync(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };
  const sensors = getLatestSensors(prediction);
  const probability = prediction?.failure_probability;
  const cycleCount = prediction?.sensor_data?.[0]?.length || 30;
  return (
    <>
      <PageHeading
        eyebrow="Decision support"
        title="AI Prediction"
        description="Run the existing engine health prediction and review its returned assessment."
        actions={<button className="button button-primary" onClick={handlePredict} disabled={loading}>{loading ? 'Analyzing…' : 'Predict'}</button>}
      />
      <StateBanner loading={loading} error={error} />
      {prediction ? (
        <div className="prediction-layout">
          <section className="panel prediction-overview">
            <div className="prediction-title-row">
              <div><p className="eyebrow">Latest assessment</p><h2>Aircraft A-320 <span className="subtle-separator">/</span> Engine 1</h2></div>
              <StatusBadge value={prediction.health_status} />
            </div>
            <div className="prediction-metrics">
              <div><span>Current cycle</span><strong>{cycleCount}</strong></div>
              <div><span>Remaining useful life</span><strong>{Number(prediction.predicted_rul).toFixed(1)} <small>cycles</small></strong></div>
              <div><span>Failure probability</span><strong>{probability != null ? `${(Number(probability) * 100).toFixed(1)}%` : '—'}</strong></div>
              <div><span>Confidence score</span><strong>{prediction.ai_confidence != null ? `${Number(prediction.ai_confidence).toFixed(1)}%` : '—'}</strong></div>
            </div>
            <div className="prediction-footer"><span>Last sync</span><strong>{lastSync || 'Just now'}</strong></div>
          </section>
          <section className="panel recommendation-panel">
            <div className="panel-heading"><span className="recommendation-symbol">✳</span><div><p className="eyebrow">Model recommendation</p><h2>Maintenance recommendation</h2></div></div>
            <p className="recommendation-text">{prediction.maintenance_recommendation}</p>
            <div className="recommendation-meta"><span>Health status</span><StatusBadge value={prediction.health_status} /></div>
          </section>
          {sensors && <section className="panel compact-readings"><p className="eyebrow">Latest engine readings</p><div className="reading-strip">{Object.entries(sensors).slice(0, 4).map(([name, item]) => <div key={name}><span>{name.replace(/([A-Z])/g, ' $1')}</span><strong>{Number(item.value).toFixed(1)} <small>{item.unit}</small></strong></div>)}</div></section>}
        </div>
      ) : (
        !loading && <div className="panel empty-state"><span className="empty-icon">✳</span><h2>Ready to assess engine health</h2><p>Use Predict to request the existing backend assessment for this aircraft.</p><button className="button button-primary" onClick={handlePredict}>Run prediction</button></div>
      )}
    </>
  );
}

function MaintenancePage() {
  const { prediction, lastSync } = useAppPrediction();
  const status = prediction?.health_status || 'Awaiting prediction';
  const priority = prediction?.risk_level || '—';
  const recommendation = prediction?.maintenance_recommendation || 'Run an AI prediction to receive an engine maintenance recommendation.';
  const component = /compressor/i.test(recommendation) ? 'Compressor' : /fan/i.test(recommendation) ? 'Fan assembly' : 'Engine system';
  const downtime = status === 'Critical' ? '8–12 hours · estimated' : status === 'Warning' ? '4–6 hours · estimated' : prediction ? '2–4 hours · estimated' : '—';
  const schedule = status === 'Critical' ? 'Before next flight' : status === 'Warning' ? 'Within 20 cycles' : prediction ? 'Next scheduled inspection' : 'Pending assessment';
  return (
    <>
      <PageHeading eyebrow="Maintenance planning" title="Maintenance" description="Recommended action and planning details for the selected engine." />
      <div className="maintenance-grid">
        <section className="panel maintenance-action">
          <div className="panel-heading"><span className="recommendation-symbol">⚒</span><div><p className="eyebrow">Recommended action</p><h2>{component}</h2></div><StatusBadge value={priority} /></div>
          <p className="maintenance-recommendation">{recommendation}</p>
          <div className="maintenance-facts">
            <div><span>Priority</span><strong>{priority}</strong></div>
            <div><span>Affected component</span><strong>{component}</strong></div>
            <div><span>Estimated downtime</span><strong>{downtime}</strong></div>
            <div><span>Maintenance schedule</span><strong>{schedule}</strong></div>
          </div>
        </section>
        <section className="panel repairs-panel">
          <p className="eyebrow">Aircraft A-320 · Engine 1</p><h2>Previous repairs</h2>
          <div className="no-records">No repair history is included in the current prediction data.</div>
        </section>
        <section className="panel timeline-panel">
          <p className="eyebrow">Service workflow</p><h2>Maintenance timeline</h2>
          <ol className="timeline">
            <li className={prediction ? 'complete' : ''}><span className="timeline-point" /><div><strong>Health assessment</strong><span>{prediction ? `Completed${lastSync ? ` · ${lastSync}` : ''}` : 'Awaiting prediction'}</span></div></li>
            <li className={prediction ? 'current' : ''}><span className="timeline-point" /><div><strong>Review recommended action</strong><span>{prediction ? 'Ready for maintenance review' : 'Available after assessment'}</span></div></li>
            <li><span className="timeline-point" /><div><strong>Schedule maintenance</strong><span>{prediction ? schedule : 'Pending assessment'}</span></div></li>
          </ol>
        </section>
      </div>
    </>
  );
}

function SettingsPage() {
  const [backend, setBackend] = useState({ checking: true, online: false, model: false, message: 'Checking service…' });
  useEffect(() => {
    let active = true;
    fetch('http://127.0.0.1:8000/health')
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (active) setBackend({
          checking: false,
          online: response.ok,
          model: response.ok && (
            data.model_loaded === true ||
            data.status === 'healthy' ||
            data.backend === 'healthy' ||
            data.data?.model_loaded === true ||
            data.data?.status === 'healthy'
          ),
          message: response.ok ? 'Connected' : `HTTP ${response.status}`,
        });
      })
      .catch(() => {
        if (active) setBackend({ checking: false, online: false, model: false, message: 'Unavailable' });
      });
    return () => { active = false; };
  }, []);
  const values = [
    ['Backend status', backend.checking ? 'Checking…' : backend.online ? 'Online' : 'Offline', backend.online ? 'green' : 'red'],
    ['Model status', backend.checking ? 'Checking…' : backend.model ? 'Ready' : 'Unavailable', backend.model ? 'green' : 'orange'],
    ['API status', backend.message, backend.online ? 'green' : 'red'],
    ['Simulation mode', 'Active', 'blue'],
    ['Theme', 'Light aviation', 'blue'],
  ];
  return (
    <>
      <PageHeading eyebrow="Application preferences" title="Settings" description="Service connectivity and display configuration." />
      <section className="panel settings-panel">
        <div className="settings-title"><div><p className="eyebrow">System configuration</p><h2>Application status</h2></div><button className="button button-secondary" onClick={() => window.location.reload()}>Refresh status</button></div>
        <div className="settings-list">{values.map(([label, value, tone]) => <div className="settings-row" key={label}><span>{label}</span><strong className={`setting-value ${tone}`}><i />{value}</strong></div>)}</div>
        <p className="settings-note">Status is checked against the existing backend health endpoint. No backend configuration is changed here.</p>
      </section>
    </>
  );
}

function AppLayout() {
  const predictionState = usePrediction();
  const [lastSync, setLastSync] = useState('');
  const contextValue = useMemo(() => ({ ...predictionState, lastSync, setLastSync }), [predictionState, lastSync]);
  return (
    <PredictionContext.Provider value={contextValue}>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="brand"><div className="brand-mark">A</div><div><strong>AEROTWIN</strong><span>FLEET INTELLIGENCE</span></div></div>
          <div className="sidebar-section-label">WORKSPACE</div>
          <nav className="sidebar-nav" aria-label="Main navigation">
            {navItems.map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}><span className="nav-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span></NavLink>)}
          </nav>
          <div className="sidebar-footer"><span className="connection-dot" /><div><strong>System online</strong><span>Simulation environment</span></div></div>
        </aside>
        <main className="main-content">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/digital-twin" element={<DigitalTwinPage />} />
            <Route path="/telemetry" element={<TelemetryPage />} />
            <Route path="/prediction" element={<PredictionPage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <footer className="content-footer"><span>Aircraft Digital Twin</span><span>Predictive maintenance workspace</span></footer>
        </main>
      </div>
    </PredictionContext.Provider>
  );
}

export default function App() {
  return <BrowserRouter><AppLayout /></BrowserRouter>;
}
