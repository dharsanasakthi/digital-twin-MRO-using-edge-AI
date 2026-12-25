const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const randomBetween = (min, max) => Math.random() * (max - min) + min;

export const ENGINE_CONDITIONS = ['Healthy', 'Warning', 'Critical'];

export const conditionProfiles = {
  Healthy: {
    predictedRul: () => randomBetween(130, 210),
    riskLevel: 'Low',
    failureProbability: () => randomBetween(0.04, 0.15),
    aiConfidence: () => randomBetween(94, 99),
    temperature: { base: 92, spread: 7 },
    oilTemp: { base: 85, spread: 8 },
    pressure: { base: 165, spread: 8 },
    vibration: { base: 0.9, spread: 0.5 },
    fuelFlow: { base: 1600, spread: 160 },
    fanSpeed: { base: 6400, spread: 220 },
    coreSpeed: { base: 7600, spread: 280 },
    airFlow: { base: 18, spread: 2 },
    pressureWave: 4,
    temperatureTrend: 3,
    vibrationTrend: 0.15,
    maintenanceRecommendation: 'Routine inspection after 100 cycles.',
    aiInsights: [
      'Engine operating normally',
      'Stable vibration signature',
      'Normal temperature envelope',
      'Fuel efficiency stable',
    ],
  },
  Warning: {
    predictedRul: () => randomBetween(52, 105),
    riskLevel: 'Medium',
    failureProbability: () => randomBetween(0.32, 0.58),
    aiConfidence: () => randomBetween(78, 90),
    temperature: { base: 102, spread: 8 },
    oilTemp: { base: 92, spread: 9 },
    pressure: { base: 170, spread: 12 },
    vibration: { base: 1.8, spread: 0.75 },
    fuelFlow: { base: 1720, spread: 200 },
    fanSpeed: { base: 6800, spread: 300 },
    coreSpeed: { base: 8100, spread: 340 },
    airFlow: { base: 16.5, spread: 2.4 },
    pressureWave: 8,
    temperatureTrend: 6,
    vibrationTrend: 0.28,
    maintenanceRecommendation: 'Inspect compressor within 20 cycles.',
    aiInsights: [
      'Increasing vibration trend',
      'Compressor efficiency dropping',
      'Temperature slightly elevated',
      'Continue monitoring in next cycle',
    ],
  },
  Critical: {
    predictedRul: () => randomBetween(12, 40),
    riskLevel: 'High',
    failureProbability: () => randomBetween(0.8, 0.99),
    aiConfidence: () => randomBetween(82, 95),
    temperature: { base: 118, spread: 12 },
    oilTemp: { base: 105, spread: 14 },
    pressure: { base: 182, spread: 16 },
    vibration: { base: 3.8, spread: 1.5 },
    fuelFlow: { base: 1880, spread: 260 },
    fanSpeed: { base: 7200, spread: 420 },
    coreSpeed: { base: 8600, spread: 430 },
    airFlow: { base: 14.2, spread: 2.9 },
    pressureWave: 16,
    temperatureTrend: 11,
    vibrationTrend: 0.52,
    maintenanceRecommendation: 'Ground aircraft immediately. Replace affected component.',
    aiInsights: [
      'High vibration detected',
      'Rapid temperature increase',
      'Pressure instability',
      'Immediate inspection required',
    ],
  },
};

const generateSensorVector = (condition, index, totalSteps) => {
  const profile = conditionProfiles[condition];
  const progress = index / (totalSteps - 1);

  const temperature = clamp(
    profile.temperature.base + progress * profile.temperatureTrend + randomBetween(-profile.temperature.spread, profile.temperature.spread),
    70,
    150,
  );
  const oilTemp = clamp(
    profile.oilTemp.base + progress * (profile.temperatureTrend * 0.8) + randomBetween(-profile.oilTemp.spread, profile.oilTemp.spread),
    60,
    140,
  );
  const pressure = clamp(
    profile.pressure.base + Math.sin(index / 3) * profile.pressureWave + randomBetween(-profile.pressure.spread, profile.pressure.spread),
    120,
    230,
  );
  const vibration = clamp(
    profile.vibration.base + progress * profile.vibrationTrend + randomBetween(-profile.vibration.spread, profile.vibration.spread),
    0.2,
    8.5,
  );
  const fuelFlow = clamp(profile.fuelFlow.base + randomBetween(-profile.fuelFlow.spread, profile.fuelFlow.spread), 1100, 2300);
  const fanSpeed = clamp(profile.fanSpeed.base + randomBetween(-profile.fanSpeed.spread, profile.fanSpeed.spread), 5000, 8200);
  const coreSpeed = clamp(profile.coreSpeed.base + randomBetween(-profile.coreSpeed.spread, profile.coreSpeed.spread), 6500, 9800);
  const airFlow = clamp(profile.airFlow.base + randomBetween(-profile.airFlow.spread, profile.airFlow.spread), 9, 24);

  return [
    temperature,
    oilTemp,
    temperature * 0.82,
    pressure * 0.74,
    vibration,
    temperature * 0.58,
    pressure * 0.88,
    fuelFlow * 0.9,
    pressure,
    temperature * 0.64,
    fanSpeed * 0.9,
    coreSpeed * 0.78,
    fuelFlow,
    fanSpeed,
    coreSpeed,
    airFlow * 0.9,
    airFlow,
    vibration * 2.1 + temperature * 0.18,
  ];
};

export const simulateEnginePrediction = (basePayload = null) => {
  const condition = ENGINE_CONDITIONS[Math.floor(Math.random() * ENGINE_CONDITIONS.length)];
  const profile = conditionProfiles[condition];
  const predictedRul = profile.predictedRul();
  const failureProbability = profile.failureProbability();
  const sensorData = Array.from({ length: 30 }, (_, index) => generateSensorVector(condition, index, 30));
  const healthStatus = condition;

  return {
    ...basePayload,
    predicted_rul: Number(predictedRul.toFixed(1)),
    health_status: healthStatus,
    risk_level: profile.riskLevel,
    maintenance_recommendation: profile.maintenanceRecommendation,
    failure_probability: Number(failureProbability.toFixed(3)),
    ai_insights: [...profile.aiInsights],
    ai_confidence: Number(profile.aiConfidence().toFixed(1)),
    sensor_data: [sensorData],
  };
};

export const normalizeSimulatedPrediction = (payload = null) => {
  if (!payload || !payload.sensor_data) {
    return simulateEnginePrediction(payload);
  }

  const source = { ...payload };
  const condition = ENGINE_CONDITIONS[Math.floor(Math.random() * ENGINE_CONDITIONS.length)];
  const profile = conditionProfiles[condition];
  const predictedRul = profile.predictedRul();
  const failureProbability = profile.failureProbability();

  return {
    ...source,
    predicted_rul: Number(predictedRul.toFixed(1)),
    health_status: condition,
    risk_level: profile.riskLevel,
    maintenance_recommendation: profile.maintenanceRecommendation,
    failure_probability: Number(failureProbability.toFixed(3)),
    ai_insights: [...profile.aiInsights],
    ai_confidence: Number(profile.aiConfidence().toFixed(1)),
    sensor_data: Array.isArray(source.sensor_data) && Array.isArray(source.sensor_data[0])
      ? [source.sensor_data[0].map((row, index) => {
          const simulatedRow = generateSensorVector(condition, index, source.sensor_data[0].length || 30);
          return row.map((value, featureIndex) => (
            Number.isFinite(value) ? value * 0.6 + simulatedRow[featureIndex] * 0.4 : simulatedRow[featureIndex]
          ));
        })]
      : [[...generateSensorVector(condition, 0, 30)]],
  };
};
