import { useCallback, useState } from 'react';
import { predictAircraftHealth } from '../services/predictionService';
import { simulateEnginePrediction } from '../simulations/engineSimulation';

export const usePrediction = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [prediction, setPrediction] = useState(null);

  const runPrediction = useCallback(async (sensorData) => {
    console.log('[debug] runPrediction() started', { sensorData });
    setLoading(true);
    setError('');

    try {
      console.log('[debug] before predictAircraftHealth()');
      const result = await predictAircraftHealth(sensorData);
      const simulatedResult = simulateEnginePrediction(result);
      setPrediction(simulatedResult);
      return simulatedResult;
    } catch (err) {
      const message =
        err?.response?.data?.detail ||
        'Backend unavailable. Please confirm the FastAPI service is running on http://127.0.0.1:8000';
      setError(message);
      setPrediction(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, error, prediction, runPrediction, setPrediction };
};
