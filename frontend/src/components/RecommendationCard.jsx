export default function RecommendationCard({ recommendation, healthStatus, aiInsights = [], failureProbability = 0 }) {
  const tone = {
    Healthy: '#22c55e',
    Warning: '#f59e0b',
    Critical: '#ef4444',
    default: '#60a5fa',
  };

  return (
    <div className="glass panel-card recommendation-card">
      <div className="panel-header compact">
        <div>
          <p className="section-kicker">Guidance</p>
          <h3>AI Recommendation</h3>
        </div>
        <div className="panel-icon gold">🔧</div>
      </div>

      <div className="recommendation-box" style={{ borderLeftColor: tone[healthStatus] || tone.default }}>
        <div className="recommendation-summary-row">
          <p>{recommendation}</p>
          <div className="failure-probability-pill">
            <span>Failure risk</span>
            <strong>{Number(failureProbability * 100).toFixed(0)}%</strong>
          </div>
        </div>

        {aiInsights.length > 0 && (
          <ul className="insight-list">
            {aiInsights.map((insight) => (
              <li key={insight}>{insight}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
