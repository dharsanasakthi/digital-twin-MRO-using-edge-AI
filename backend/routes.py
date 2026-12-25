"""API route definitions for the predictive maintenance backend.

This file contains all application endpoints: the root status, health check, and
prediction route. The prediction route uses a dedicated sensor source interface so
that the pipeline remains identical whether the data comes from a simulation,
historical data, or real-time sensors later.
"""

from __future__ import annotations

import numpy as np
import tensorflow as tf
from fastapi import APIRouter, Body

from .model_loader import get_model, get_scaler
from .schemas import PredictRequest, PredictionResponse
from .sensor_simulator import get_sensor_sequence

router = APIRouter()


def determine_health(predicted_rul: float):
    """Classify the RUL prediction into a health state and risk band."""
    if predicted_rul > 100:
        return (
            "Healthy",
            "Low",
            "Continue routine monitoring and scheduled inspections. No immediate maintenance needed.",
        )
    if predicted_rul >= 50:
        return (
            "Warning",
            "Medium",
            "Schedule a maintenance inspection soon and review the unit's condition before the next cycle.",
        )
    return (
        "Critical",
        "High",
        "Immediate maintenance action is required. Prioritize inspection and repair before continued operation.",
    )


@router.get("/")
async def read_root():
    """Report that the API is running and that the model has been loaded."""
    return {"status": "running", "model_loaded": True}


@router.get("/health")
async def health_check():
    """Return a lightweight health report, including the installed TensorFlow version."""
    return {"backend": "healthy", "tensorflow": tf.__version__}


@router.post("/predict", response_model=PredictionResponse)
async def predict(payload: PredictRequest | None = Body(default=None)):
    """Generate a realistic engine sequence and run inference on it.

    The sensor source is abstracted behind get_sensor_sequence(). This means the
    data acquisition layer can later be swapped from a simulator to live sensor
    reads without changing the inference pipeline or API contract. A request body
    is optional so the endpoint still works when no sensor payload is supplied.
    """
    model = get_model()
    scaler = get_scaler()

    if payload is not None and payload.sensor_data is not None:
        sensor_sequence = np.asarray(payload.sensor_data, dtype=np.float32)
    else:
        sensor_sequence = get_sensor_sequence()

    if sensor_sequence.shape != (1, 30, 18):
        sensor_sequence = np.asarray(sensor_sequence, dtype=np.float32).reshape(1, 30, 18)

    raw_features = sensor_sequence.reshape(-1, 18)
    scaled_features = scaler.transform(raw_features).reshape(1, 30, 18)

    prediction = model.predict(scaled_features, verbose=0)
    predicted_rul = float(prediction[0][0])
    health_status, risk_level, recommendation = determine_health(predicted_rul)

    return {
        "predicted_rul": predicted_rul,
        "health_status": health_status,
        "risk_level": risk_level,
        "maintenance_recommendation": recommendation,
        "sensor_data": sensor_sequence.tolist(),
    }
