"""Runtime loader for the saved LSTM model and scaler.

This module keeps the trained assets in memory for the life of the FastAPI app.
It intentionally avoids reloading the model or scaler for each request, because
that would add latency and is unnecessary once the process is initialized.
"""

from __future__ import annotations

import pickle
from pathlib import Path
from typing import Tuple

import tensorflow as tf

PROJECT_ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = PROJECT_ROOT / "outputs" / "models" / "baseline_lstm_model.keras"
SCALER_PATH = PROJECT_ROOT / "outputs" / "models" / "scaler.pkl"

_model: tf.keras.Model | None = None
_scaler = None


def load_artifacts() -> Tuple[tf.keras.Model, object]:
    """Load the saved Keras model and pickled StandardScaler once.

    The function checks module-level singletons before reading from disk. This
    ensures the backend loads the artifacts on startup and reuses them during the
    full app lifetime instead of reinitializing them per request.
    """
    global _model, _scaler

    if _model is None or _scaler is None:
        _model = tf.keras.models.load_model(str(MODEL_PATH), compile=False)
        with open(SCALER_PATH, "rb") as scaler_file:
            _scaler = pickle.load(scaler_file)

    return _model, _scaler


def get_model() -> tf.keras.Model:
    """Return the cached model instance."""
    model, _ = load_artifacts()
    return model


def get_scaler():
    """Return the cached scaler instance."""
    _, scaler = load_artifacts()
    return scaler
