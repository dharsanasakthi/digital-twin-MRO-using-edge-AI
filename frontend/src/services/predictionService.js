import { apiClient } from '../api/client';

const describeShape = (value) => {
  if (!Array.isArray(value)) return 'non-array';
  if (value.length === 0) return '(0)';

  const first = value[0];
  if (!Array.isArray(first)) return `(${value.length})`;
  if (value.length === 1 && Array.isArray(first[0])) {
    return `(${value.length}, ${first.length}, ${first[0].length})`;
  }

  return `(${value.length}, ${first.length})`;
};

export const normalizeSensorData = (sensorData) => {
  if (!Array.isArray(sensorData)) {
    throw new Error(`Sensor data must be an array. Received: ${describeShape(sensorData)}`);
  }

  const isExactSingleSequence =
    sensorData.length === 1 &&
    Array.isArray(sensorData[0]) &&
    sensorData[0].length === 30 &&
    Array.isArray(sensorData[0][0]) &&
    sensorData[0][0].length === 18;

  if (isExactSingleSequence) {
    return sensorData;
  }

  const isSingleSequenceFromThirtyByEighteen =
    sensorData.length === 30 &&
    Array.isArray(sensorData[0]) &&
    sensorData[0].length === 18;

  if (isSingleSequenceFromThirtyByEighteen) {
    return [sensorData];
  }

  const isNestedOneTooDeep =
    sensorData.length === 1 &&
    Array.isArray(sensorData[0]) &&
    sensorData[0].length === 1 &&
    Array.isArray(sensorData[0][0]) &&
    Array.isArray(sensorData[0][0][0]);

  if (isNestedOneTooDeep) {
    return [sensorData[0][0]];
  }

  throw new Error(`Invalid sensor shape: expected (1, 30, 18). Received ${describeShape(sensorData)}`);
};

export const predictAircraftHealth = async (sensorData) => {
  if (sensorData == null) {
    const response = await apiClient.post('/predict');
    return response.data;
  }

  const normalizedSensorData = normalizeSensorData(sensorData);

  const response = await apiClient.post('/predict', {
    sensor_data: normalizedSensorData,
  });

  return response.data;
};
