import { useEffect, useMemo, useState } from 'react';
import AircraftDigitalTwinPanel from '../components/AircraftDigitalTwinPanel';
import AircraftInfoCard from '../components/AircraftInfoCard';
import DigitalTwinStatusCard from '../components/DigitalTwinStatusCard';
import RecommendationCard from '../components/RecommendationCard';
import SensorValueCard from '../components/SensorValueCard';
import TrendChart from '../components/TrendChart';
import { usePrediction } from '../hooks/usePrediction';
import { generateOperationsSnapshot, buildAircraftInfo } from '../simulations/operationsData';

const randomBetween = (min, max) => Math.random() * (max - min) + min;

const getHealthTone = (status) => {
  if (status === 'Healthy') return 'Healthy';
  if (status === 'Warning') return 'Warning';
  if (status === 'Critical') return 'Critical';
  return 'default';
};

const buildFleetOverview = () => {
  const totalAircraft = 36 + Math.floor(Math.random() * 16);
  const criticalAircraft = Math.floor(Math.random() * 5) + 1;
  const warningAircraft = Math.floor(Math.random() * 10) + 3;
  const healthyAircraft = Math.max(12, totalAircraft - warningAircraft - criticalAircraft);
  const flightsToday = 84 + Math.floor(Math.random() * 90);
  const averageFleetRul = 118 + Math.floor(Math.random() * 55);

  return {
    totalAircraft,
    healthyAircraft,
    warningAircraft,
    criticalAircraft,
    flightsToday,
    averageFleetRul,
  };
};

const buildTrendData = (sensorData) => {
  if (!sensorData || sensorData.length === 0) return [];

  const sequence = sensorData[0];
  return sequence.map((row, index) => ({
    cycle: index + 1,
    temperature: row[0] ?? 0,
    pressure: row[8] ?? 0,
    vibration: row[4] ?? 0,
  }));
};

const buildLiveSensorValues = (sensorData) => {
  if (!sensorData || sensorData.length === 0) return null;

  const latest = sensorData[0][sensorData[0].length - 1];

  return {
    temperature: { value: latest[0] ?? 0, unit: '°C' },
    pressure: { value: latest[8] ?? 0, unit: 'psi' },
    fuelFlow: { value: latest[12] ?? 0, unit: 'kg/h' },
    fanSpeed: { value: latest[13] ?? 0, unit: 'RPM' },
    coreSpeed: { value: latest[14] ?? 0, unit: 'RPM' },
    oilTemperature: { value: latest[1] ?? 0, unit: '°C' },
    vibration: { value: latest[4] ?? 0, unit: 'mm/s' },
    airFlow: { value: latest[16] ?? 0, unit: 'kg/s' },
  };
};

export default function DashboardPage() {
  const { loading, error, prediction, runPrediction } = usePrediction();
  const [lastUpdated, setLastUpdated] = useState('');
  const [animationToken, setAnimationToken] = useState(0);
  const [selectedEngine, setSelectedEngine] = useState('Engine 1');
  const [fleetOverview, setFleetOverview] = useState(() => buildFleetOverview());
  const [operationsSnapshot, setOperationsSnapshot] = useState(() => generateOperationsSnapshot(null, null));

  const aircraftInfo = useMemo(() => buildAircraftInfo(prediction, {
    aircraftId: 'A-320',
    aircraftModel: 'A320',
    flightNumber: 'AI302',
    engineNumber: 'ENG-1',
    predictionTimestamp: new Date().toLocaleString(),
  }), [prediction]);

  useEffect(() => {
    if (prediction) {
      setOperationsSnapshot(generateOperationsSnapshot(prediction, aircraftInfo));
    }
  }, [prediction, aircraftInfo]);

  const activeHealthTone = useMemo(() => {
    if (!prediction) return 'default';
    return getHealthTone(prediction.health_status);
  }, [prediction]);

  const rulProgress = prediction ? Math.max(0, Math.min((prediction.predicted_rul / 200) * 100, 100)) : 0;
  const sensorValues = useMemo(() => buildLiveSensorValues(prediction?.sensor_data), [prediction]);
  const trendData = useMemo(() => buildTrendData(prediction?.sensor_data), [prediction]);

  const handlePredict = async () => {
    console.log('[debug] Predict button clicked');
    const nextFleetOverview = buildFleetOverview();
    setFleetOverview(nextFleetOverview);
    setAnimationToken((value) => value + 1);
    setSelectedEngine((current) => current || 'Engine 1');
    const result = await runPrediction();
    if (result) {
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setOperationsSnapshot(generateOperationsSnapshot(result, aircraftInfo));
    }
  };

  const fleetKpis = [
    { label: 'Total Aircraft', value: fleetOverview.totalAircraft, icon: '✈️', tone: 'blue' },
    { label: 'Healthy Aircraft', value: fleetOverview.healthyAircraft, icon: '✅', tone: 'green' },
    { label: 'Warning Aircraft', value: fleetOverview.warningAircraft, icon: '⚠️', tone: 'amber' },
    { label: 'Critical Aircraft', value: fleetOverview.criticalAircraft, icon: '⛔', tone: 'red' },
    { label: 'Flights Today', value: fleetOverview.flightsToday, icon: '🛫', tone: 'indigo' },
    { label: 'Average Fleet RUL', value: `${fleetOverview.averageFleetRul} cycles`, icon: '📈', tone: 'cyan' },
  ];

  const aiInsightLabel = prediction?.health_status === 'Healthy'
    ? 'AI Confidence'
    : prediction?.health_status === 'Warning'
      ? 'AI Confidence'
      : 'AI Confidence';

  return (
    <div className="dashboard-shell">
      <header className="topbar glass">
        <div>
          <p className="eyebrow">Flight Operations Control</p>
          <h1>Aircraft Digital Twin</h1>
        </div>

        <div className="topbar-actions">
          <div className="timestamp-box">
            <span className="tiny-label">Last sync</span>
            <strong>{lastUpdated || '--:--'}</strong>
          </div>
          <button className="primary-button" onClick={handlePredict} disabled={loading}>
            {loading ? 'Analyzing...' : 'Predict'}
          </button>
        </div>
      </header>

      {loading && (
        <div className="glass loading-panel" aria-live="polite">
          <div className="spinner" />
          <span>Running predictive maintenance analysis...</span>
        </div>
      )}

      {error && (
        <div className="glass error-panel" role="alert">
          <strong>Backend unavailable:</strong> {error}
        </div>
      )}

      {!loading && !prediction && !error && (
        <div className="glass idle-panel">
          Waiting for aircraft data analysis.
        </div>
      )}

      {prediction && (
        <div key={animationToken} className="prediction-animate">
          <section className="fleet-overview glass">
            <div className="fleet-overview-header">
              <div>
                <p className="section-kicker">Fleet Overview</p>
                <h2>Operational Status</h2>
              </div>
              <span className="fleet-live-badge">Live</span>
            </div>

            <div className="fleet-kpi-grid">
              {fleetKpis.map((kpi) => (
                <div key={kpi.label} className={`fleet-kpi-card ${kpi.tone}`}>
                  <div className="fleet-kpi-topline">
                    <span className="fleet-kpi-icon">{kpi.icon}</span>
                    <span className="fleet-kpi-label">{kpi.label}</span>
                  </div>
                  <div className="fleet-kpi-value">{kpi.value}</div>
                </div>
              ))}
            </div>
          </section>

          <AircraftDigitalTwinPanel
            healthStatus={prediction.health_status}
            sensorValues={sensorValues}
            prediction={prediction}
            aircraftInfo={aircraftInfo}
            selectedEngine={selectedEngine}
            onSelectEngine={setSelectedEngine}
          />

          <section className="overview-grid">
            <AircraftInfoCard aircraftInfo={aircraftInfo} />

            <div className="glass panel-card health-panel">
              <div className="panel-header compact">
                <div>
                  <p className="section-kicker">Engine Health</p>
                  <h3>System Status</h3>
                </div>
                <div className="panel-icon green">●</div>
              </div>

              <div className="health-main">
                <div className="health-pill" style={{ background: activeHealthTone === 'Healthy' ? '#22c55e' : activeHealthTone === 'Warning' ? '#f59e0b' : '#ef4444' }}>
                  {prediction.health_status}
                </div>
                <div className="major-metric">
                  <span>Remaining Useful Life</span>
                  <strong>{Number(prediction.predicted_rul).toFixed(1)}</strong>
                  <small>cycles</small>
                </div>
              </div>

              <div className="health-small-grid">
                <div className="mini-stat">
                  <span>Risk Level</span>
                  <strong>{prediction.risk_level}</strong>
                </div>
                <div className="mini-stat">
                  <span>Health</span>
                  <strong>{prediction.health_status}</strong>
                </div>
                <div className="mini-stat">
                  <span>Failure Probability</span>
                  <strong>{Number(prediction.failure_probability * 100 || 0).toFixed(0)}%</strong>
                </div>
              </div>

              <div className="progress-block">
                <div className="progress-row">
                  <span>RUL Health Index</span>
                  <strong>{Math.round(rulProgress)}%</strong>
                </div>
                <div className="progress-shell">
                  <div className="progress-fill" style={{ width: `${rulProgress}%` }} />
                </div>
              </div>
            </div>

            <DigitalTwinStatusCard
              status={prediction.health_status}
              lastSync={lastUpdated || aircraftInfo.predictionTimestamp}
              simulationMode="Active"
            />
          </section>

          <section className="sensor-grid">
            {sensorValues && (
              <>
                <SensorValueCard label="Temperature" value={Number(sensorValues.temperature.value).toFixed(1)} unit={sensorValues.temperature.unit} icon="🌡" />
                <SensorValueCard label="Pressure" value={Number(sensorValues.pressure.value).toFixed(1)} unit={sensorValues.pressure.unit} icon="⏱" />
                <SensorValueCard label="Fuel Flow" value={Number(sensorValues.fuelFlow.value).toFixed(1)} unit={sensorValues.fuelFlow.unit} icon="⛽" />
                <SensorValueCard label="Fan Speed" value={Number(sensorValues.fanSpeed.value).toFixed(0)} unit={sensorValues.fanSpeed.unit} icon="🌀" />
                <SensorValueCard label="Core Speed" value={Number(sensorValues.coreSpeed.value).toFixed(0)} unit={sensorValues.coreSpeed.unit} icon="⚙" />
                <SensorValueCard label="Oil Temperature" value={Number(sensorValues.oilTemperature.value).toFixed(1)} unit={sensorValues.oilTemperature.unit} icon="🛢" />
                <SensorValueCard label="Vibration" value={Number(sensorValues.vibration.value).toFixed(2)} unit={sensorValues.vibration.unit} icon="📳" />
                <SensorValueCard label="Air Flow" value={Number(sensorValues.airFlow.value).toFixed(1)} unit={sensorValues.airFlow.unit} icon="💨" />
              </>
            )}
          </section>

          <section className="operations-grid">
            <div className="glass panel-card feed-panel">
              <div className="panel-header compact">
                <div>
                  <p className="section-kicker">Operations Feed</p>
                  <h3>Live Event Feed</h3>
                </div>
              </div>
              <div className="event-feed-list">
                {operationsSnapshot.eventFeed.map((event, index) => (
                  <div key={`${event.time}-${event.message}-${index}`} className={`event-feed-item ${event.priority.toLowerCase()}`}>
                    <span className="event-time">{event.time}</span>
                    <span className="event-message">{event.message}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass panel-card analytics-panel">
              <div className="panel-header compact">
                <div>
                  <p className="section-kicker">Fleet Analytics</p>
                  <h3>Operational KPIs</h3>
                </div>
              </div>
              <div className="analytics-grid">
                <div className="analytic-card">
                  <span>Average Fleet RUL</span>
                  <strong>{operationsSnapshot.fleetAnalytics.averageFleetRul.toFixed(1)} cycles</strong>
                </div>
                <div className="analytic-card">
                  <span>Average Fleet Temperature</span>
                  <strong>{operationsSnapshot.fleetAnalytics.averageFleetTemperature.toFixed(1)} °C</strong>
                </div>
                <div className="analytic-card">
                  <span>Average Fleet Vibration</span>
                  <strong>{operationsSnapshot.fleetAnalytics.averageFleetVibration.toFixed(2)} mm/s</strong>
                </div>
                <div className="analytic-card">
                  <span>Aircraft Requiring Maintenance</span>
                  <strong>{operationsSnapshot.fleetAnalytics.aircraftRequiringMaintenance}</strong>
                </div>
                <div className="analytic-card">
                  <span>Most Common Fault</span>
                  <strong>{operationsSnapshot.fleetAnalytics.mostCommonFault}</strong>
                </div>
                <div className="analytic-card">
                  <span>Average Failure Probability</span>
                  <strong>{operationsSnapshot.fleetAnalytics.averageFailureProbability.toFixed(1)}%</strong>
                </div>
              </div>
            </div>
          </section>

          <section className="fleet-table-panel glass panel-card">
            <div className="panel-header compact">
              <div>
                <p className="section-kicker">Fleet Management</p>
                <h3>Fleet Status</h3>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Aircraft</th>
                    <th>Flight</th>
                    <th>Engine</th>
                    <th>Health</th>
                    <th>Risk</th>
                    <th>Predicted RUL</th>
                    <th>Failure Probability</th>
                  </tr>
                </thead>
                <tbody>
                  {operationsSnapshot.fleetTable.map((row) => (
                    <tr key={row.aircraft} className={row.aircraft === aircraftInfo.aircraftId || row.flight === aircraftInfo.flightNumber ? 'table-row-selected' : ''}>
                      <td>{row.aircraft}</td>
                      <td>{row.flight}</td>
                      <td>{row.engine}</td>
                      <td><span className={`status-badge ${row.health.toLowerCase()}`}>{row.health}</span></td>
                      <td>{row.risk}</td>
                      <td>{row.predictedRul.toFixed(1)} cycles</td>
                      <td>{(row.failureProbability * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="info-grid-panel">
            <div className="glass panel-card flight-info-panel">
              <div className="panel-header compact">
                <div>
                  <p className="section-kicker">Flight Information</p>
                  <h3>Mission Profile</h3>
                </div>
              </div>
              <div className="flight-info-grid">
                <div className="info-item"><span className="info-label">Flight Number</span><strong>{operationsSnapshot.flightInfo.flightNumber}</strong></div>
                <div className="info-item"><span className="info-label">Aircraft Model</span><strong>{operationsSnapshot.flightInfo.aircraftModel}</strong></div>
                <div className="info-item"><span className="info-label">Departure Airport</span><strong>{operationsSnapshot.flightInfo.departureAirport}</strong></div>
                <div className="info-item"><span className="info-label">Arrival Airport</span><strong>{operationsSnapshot.flightInfo.arrivalAirport}</strong></div>
                <div className="info-item"><span className="info-label">Altitude</span><strong>{operationsSnapshot.flightInfo.altitude.toLocaleString()} ft</strong></div>
                <div className="info-item"><span className="info-label">Ground Speed</span><strong>{operationsSnapshot.flightInfo.groundSpeed} kt</strong></div>
                <div className="info-item"><span className="info-label">Flight Phase</span><strong>{operationsSnapshot.flightInfo.flightPhase}</strong></div>
              </div>
            </div>

            <div className="glass panel-card maintenance-panel">
              <div className="panel-header compact">
                <div>
                  <p className="section-kicker">Maintenance</p>
                  <h3>Maintenance History</h3>
                </div>
              </div>
              <div className="timeline">
                {operationsSnapshot.maintenanceHistory.map((event) => (
                  <div key={`${event.date}-${event.type}-${event.engineNumber}`} className="timeline-item">
                    <span className="timeline-point" />
                    <div className="timeline-content">
                      <strong>{event.type}</strong>
                      <span>{event.date}</span>
                      <small>{event.engineNumber}</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="recommendation-grid">
            <RecommendationCard
              recommendation={prediction.maintenance_recommendation}
              healthStatus={prediction.health_status}
              aiInsights={prediction.ai_insights || []}
              failureProbability={prediction.failure_probability || 0}
            />
          </section>

          <section className="chart-grid">
            <TrendChart title="Temperature Trend" color="#2563eb" data={trendData} dataKey="temperature" unit="°C" />
            <TrendChart title="Pressure Trend" color="#10b981" data={trendData} dataKey="pressure" unit="psi" />
            <TrendChart title="Vibration Trend" color="#f59e0b" data={trendData} dataKey="vibration" unit="mm/s" />
          </section>
        </div>
      )}
    </div>
  );
}
