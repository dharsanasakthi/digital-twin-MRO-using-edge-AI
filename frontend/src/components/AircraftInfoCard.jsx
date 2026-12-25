export default function AircraftInfoCard({ aircraftInfo }) {
  const fields = [
    { label: 'Aircraft ID', value: aircraftInfo.aircraftId },
    { label: 'Flight Number', value: aircraftInfo.flightNumber },
    { label: 'Engine Number', value: aircraftInfo.engineNumber },
    { label: 'Current Cycle', value: `${aircraftInfo.currentCycle} cycles` },
    { label: 'Prediction Timestamp', value: aircraftInfo.predictionTimestamp },
  ];

  return (
    <div className="glass panel-card">
      <div className="panel-header">
        <div>
          <p className="section-kicker">Aircraft Overview</p>
          <h2>Aircraft Information</h2>
        </div>
        <div className="panel-icon blue">✈</div>
      </div>

      <div className="info-grid">
        {fields.map((field) => (
          <div key={field.label} className="info-item">
            <span className="info-label">{field.label}</span>
            <strong>{field.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
