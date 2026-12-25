import { conditionProfiles } from './engineSimulation';

const aircraftModels = ['A320', 'A321', 'A330', 'B737', 'B787'];
const flightNumbers = ['AI302', 'AI145', 'AI981', '6E712', 'UK955', 'AI771', 'AI408', 'AI204', 'UK164', '6E221'];
const airports = ['DXB', 'JFK', 'LHR', 'SIN', 'CDG', 'AMS', 'BOM', 'SFO', 'FRA', 'HKG'];
const phases = ['Taxi', 'Takeoff', 'Climb', 'Cruise', 'Descent', 'Landing'];
const maintenanceTypes = ['Fuel Filter Replaced', 'Oil Change', 'Fan Inspection', 'Compressor Cleaning', 'AI Health Scan', 'Sensor Calibration'];

const randomBetween = (min, max) => Math.random() * (max - min) + min;
const pick = (items) => items[Math.floor(Math.random() * items.length)];

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const formatTime = (date) => date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const createFleetTable = (selectedCondition, currentPrediction) => {
  const rows = [];
  const totalAircraft = 15;

  for (let i = 0; i < totalAircraft; i += 1) {
    const model = pick(aircraftModels);
    const flight = pick(flightNumbers);
    const condition = i === 0 ? selectedCondition : pick(['Healthy', 'Warning', 'Critical']);
    const profile = conditionProfiles[condition];
    const predictedRul = profile.predictedRul();
    const failureProbability = profile.failureProbability();

    rows.push({
      id: `AC-${String(i + 1).padStart(2, '0')}`,
      aircraft: `${model}-${String(i + 1).padStart(2, '0')}`,
      flight,
      engine: `ENG-${i % 3 + 1}`,
      health: condition,
      risk: profile.riskLevel,
      predictedRul: Number(predictedRul.toFixed(1)),
      failureProbability: Number(failureProbability.toFixed(3)),
      model,
      departureAirport: pick(airports),
      arrivalAirport: pick(airports),
      altitude: 28000 + Math.floor(randomBetween(2000, 18000)),
      groundSpeed: 400 + Math.floor(randomBetween(80, 240)),
      phase: pick(phases),
      temperature: profile.temperature.base + randomBetween(-4, 9),
      vibration: profile.vibration.base + randomBetween(-0.5, 1.5),
    });
  }

  if (currentPrediction) {
    rows[0] = {
      ...rows[0],
      aircraft: currentPrediction.aircraft || rows[0].aircraft,
      flight: currentPrediction.flightNumber || rows[0].flight,
      engine: currentPrediction.engineNumber || rows[0].engine,
      health: currentPrediction.health_status,
      risk: currentPrediction.risk_level,
      predictedRul: Number(currentPrediction.predicted_rul || rows[0].predictedRul),
      failureProbability: Number(currentPrediction.failure_probability || rows[0].failureProbability),
      model: currentPrediction.aircraftModel || rows[0].model,
      departureAirport: currentPrediction.departureAirport || rows[0].departureAirport,
      arrivalAirport: currentPrediction.arrivalAirport || rows[0].arrivalAirport,
      altitude: currentPrediction.altitude || rows[0].altitude,
      groundSpeed: currentPrediction.groundSpeed || rows[0].groundSpeed,
      phase: currentPrediction.flightPhase || rows[0].phase,
      temperature: currentPrediction.temperature || rows[0].temperature,
      vibration: currentPrediction.vibration || rows[0].vibration,
    };
  }

  return rows;
};

const buildFlightInfo = (prediction, aircraftInfo) => {
  const currentCondition = prediction?.health_status || 'Healthy';
  const profile = conditionProfiles[currentCondition];

  return {
    flightNumber: aircraftInfo?.flightNumber || pick(flightNumbers),
    aircraftModel: aircraftInfo?.aircraftModel || pick(aircraftModels),
    departureAirport: pick(airports),
    arrivalAirport: pick(airports),
    altitude: 24000 + Math.floor(randomBetween(5000, 22000)),
    groundSpeed: 420 + Math.floor(randomBetween(100, 240)),
    flightPhase: pick(phases),
    temperature: profile.temperature.base + randomBetween(-3, 8),
    pressure: profile.pressure.base + randomBetween(-6, 10),
    vibration: profile.vibration.base + randomBetween(-0.2, 1.3),
  };
};

const buildMaintenanceHistory = (prediction) => {
  const condition = prediction?.health_status || 'Healthy';
  const baseCount = condition === 'Critical' ? 6 : condition === 'Warning' ? 5 : 4;
  const items = [];

  for (let i = 0; i < baseCount; i += 1) {
    const date = new Date(Date.now() - (i + 1) * 1000 * 60 * 60 * 24 * (8 + (i % 4)));
    const type = pick(maintenanceTypes);
    items.push({
      date: date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
      type,
      engineNumber: `ENG-${(i % 3) + 1}`,
    });
  }

  return items;
};

const buildEventFeed = (prediction) => {
  const condition = prediction?.health_status || 'Healthy';
  const baseEvents = {
    Healthy: [
      'Digital Twin synchronized',
      'AI prediction completed',
      'Sensor stream refreshed',
      'Fuel efficiency stable',
      'Maintenance cycle aligned',
      'Fleet statistics recalculated',
      'Engine health confirmed',
      'Routine monitoring active',
    ],
    Warning: [
      'Engine vibration increased',
      'Thermal trend rising',
      'Digital Twin synchronized',
      'AI prediction completed',
      'Maintenance recommendation updated',
      'Compressor efficiency trending down',
      'Sensor stream refreshed',
      'Fleet statistics recalculated',
    ],
    Critical: [
      'High vibration alert',
      'Critical thermal excursion',
      'Pressure instability detected',
      'Immediate inspection required',
      'AI prediction flagged failure risk',
      'Maintenance recommendation escalated',
      'Grounding review initiated',
      'Flight safety protocol activated',
    ],
  };

  const now = new Date();
  const eventCount = 5 + Math.floor(Math.random() * 4);
  const eventPool = baseEvents[condition] || baseEvents.Healthy;

  return Array.from({ length: eventCount }, (_, index) => {
    const minutesAgo = index * 2;
    const time = new Date(now.getTime() - minutesAgo * 60 * 1000);
    return {
      time: formatTime(time),
      message: pick(eventPool),
      priority: condition === 'Critical' ? 'Critical' : condition === 'Warning' ? 'Warning' : 'Info',
    };
  }).sort((a, b) => a.time.localeCompare(b.time));
};

const buildFleetAnalytics = (fleetRows, prediction) => {
  const averageRul = fleetRows.reduce((sum, row) => sum + row.predictedRul, 0) / fleetRows.length;
  const averageTemperature = fleetRows.reduce((sum, row) => sum + row.temperature, 0) / fleetRows.length;
  const averageVibration = fleetRows.reduce((sum, row) => sum + row.vibration, 0) / fleetRows.length;
  const maintenanceRequired = fleetRows.filter((row) => row.health !== 'Healthy').length;
  const faults = ['Compressor Efficiency', 'Thermal Rise', 'Vibration Spike', 'Pressure Drift', 'Fuel Flow Variance'];
  const failureAvg = fleetRows.reduce((sum, row) => sum + row.failureProbability, 0) / fleetRows.length;

  return {
    averageFleetRul: Number(averageRul.toFixed(1)),
    averageFleetTemperature: Number(averageTemperature.toFixed(1)),
    averageFleetVibration: Number(averageVibration.toFixed(2)),
    aircraftRequiringMaintenance: maintenanceRequired,
    mostCommonFault: pick(faults),
    averageFailureProbability: Number((failureAvg * 100).toFixed(1)),
    currentCondition: prediction?.health_status || 'Healthy',
  };
};

export const generateOperationsSnapshot = (prediction, aircraftInfo) => {
  const selectedCondition = prediction?.health_status || 'Healthy';
  const fleetRows = createFleetTable(selectedCondition, prediction);
  const fleetAnalytics = buildFleetAnalytics(fleetRows, prediction);

  return {
    flightInfo: buildFlightInfo(prediction, aircraftInfo),
    fleetTable: fleetRows,
    maintenanceHistory: buildMaintenanceHistory(prediction),
    eventFeed: buildEventFeed(prediction),
    fleetAnalytics,
    selectedAircraft: fleetRows[0],
  };
};

export const createAircraftStatusCards = (fleetRows) => {
  return fleetRows.slice(0, 4).map((row) => ({
    id: row.aircraft,
    label: row.aircraft,
    health: row.health,
    value: `${Number(row.predictedRul).toFixed(0)} cycles`,
  }));
};

export const buildAircraftInfo = (prediction, fallback) => {
  const selectedCondition = prediction?.health_status || 'Healthy';
  const profile = conditionProfiles[selectedCondition];
  const model = fallback?.aircraftModel || pick(aircraftModels);
  const flightNumber = fallback?.flightNumber || pick(flightNumbers);

  return {
    aircraftId: fallback?.aircraftId || `A-${Math.floor(randomBetween(100, 999))}`,
    aircraftModel: model,
    flightNumber,
    engineNumber: fallback?.engineNumber || `ENG-${Math.floor(randomBetween(1, 12))}`,
    currentCycle: Math.floor(randomBetween(1800, 4200)),
    predictionTimestamp: fallback?.predictionTimestamp || new Date().toLocaleString(),
    departureAirport: pick(airports),
    arrivalAirport: pick(airports),
    altitude: clamp(24000 + Math.floor(randomBetween(4000, 22000)), 10000, 42000),
    groundSpeed: clamp(420 + Math.floor(randomBetween(70, 260)), 200, 620),
    flightPhase: pick(phases),
    temperature: profile.temperature.base + randomBetween(-4, 10),
    pressure: profile.pressure.base + randomBetween(-8, 14),
    fuelFlow: profile.fuelFlow.base + randomBetween(-120, 180),
    fanSpeed: profile.fanSpeed.base + randomBetween(-220, 280),
    coreSpeed: profile.coreSpeed.base + randomBetween(-260, 320),
    oilTemperature: profile.oilTemp.base + randomBetween(-6, 12),
    vibration: profile.vibration.base + randomBetween(-0.3, 1.5),
  };
};
