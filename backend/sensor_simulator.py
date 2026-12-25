"""Realistic aircraft engine sensor simulation for predictive maintenance.

This module intentionally separates data acquisition from the prediction pipeline.
The route layer calls get_sensor_sequence() and does not care whether the source
is a simulator, a database, or a live sensor stream.
"""

from __future__ import annotations

import numpy as np


def generate_sensor_data() -> np.ndarray:
    """Generate a realistic engine sequence with smooth degradation.

    Each call produces a fresh but physically plausible sequence. The values are
    intentionally smooth and progressive rather than random noise, yet they vary
    enough to reflect different operating conditions and degradation states.
    """
    degradation_level = np.random.uniform(0.35, 0.9)
    time_index = np.linspace(0.0, 1.0, 30, dtype=np.float32)

    features = np.zeros((30, 18), dtype=np.float32)

    # Thermal drift and cooling degradation evolve steadily over the cycle.
    features[:, 0] = 130.0 + 11.5 * time_index + 2.8 * np.sin(2.0 * np.pi * time_index)
    features[:, 1] = 144.0 + 13.0 * time_index + 3.2 * np.cos(2.0 * np.pi * time_index + 0.6)
    features[:, 2] = 176.0 + 16.0 * time_index + 2.9 * np.sin(2.2 * np.pi * time_index)
    features[:, 3] = 191.0 + 18.5 * time_index + 3.1 * np.cos(2.4 * np.pi * time_index + 0.5)

    # Increased vibration and wear as the engine degrades.
    vibration_bias = 0.08 + 0.18 * degradation_level
    features[:, 4] = 0.16 + vibration_bias * time_index + 0.03 * np.sin(2.1 * np.pi * time_index)
    features[:, 5] = 0.22 + (0.12 + 0.18 * degradation_level) * time_index + 0.04 * np.cos(2.0 * np.pi * time_index + 1.1)
    features[:, 6] = 0.19 + 0.13 * time_index + 0.03 * np.sin(2.5 * np.pi * time_index + 0.6)
    features[:, 7] = 0.25 + (0.14 + 0.16 * degradation_level) * time_index + 0.04 * np.cos(2.3 * np.pi * time_index)

    # Pressure and airflow shift gradually due to wear and thermal stress.
    features[:, 8] = 165.0 + 6.0 * time_index + 1.9 * np.sin(2.0 * np.pi * time_index)
    features[:, 9] = 152.0 + 5.8 * time_index + 1.7 * np.cos(2.0 * np.pi * time_index + 0.7)
    features[:, 10] = 100.0 - (6.0 + 3.5 * degradation_level) * time_index + 1.5 * np.sin(2.1 * np.pi * time_index)
    features[:, 11] = 95.0 - (7.0 + 4.0 * degradation_level) * time_index + 1.8 * np.cos(2.4 * np.pi * time_index)

    # Fuel and shaft efficiency drift down as degradation increases.
    features[:, 12] = 104.0 - (10.0 + 6.0 * degradation_level) * time_index + 2.4 * np.sin(2.4 * np.pi * time_index)
    features[:, 13] = 5400.0 + 260.0 * time_index + (55.0 + 35.0 * degradation_level) * np.cos(2.0 * np.pi * time_index + 0.8)
    features[:, 14] = 6200.0 + 290.0 * time_index + (45.0 + 30.0 * degradation_level) * np.sin(2.1 * np.pi * time_index)
    features[:, 15] = 86.0 - (8.0 + 5.0 * degradation_level) * time_index + 1.6 * np.cos(2.2 * np.pi * time_index)

    # Additional stable measurements maintain realistic operating profiles.
    features[:, 16] = 45.0 + 3.8 * time_index + 1.0 * np.sin(2.0 * np.pi * time_index)
    features[:, 17] = 1.20 - (0.10 + 0.06 * degradation_level) * time_index + 0.02 * np.cos(2.1 * np.pi * time_index)

    return features[np.newaxis, :, :]


def read_real_sensor_data() -> np.ndarray:
    """Placeholder for a future live or historical sensor reader.

    The prediction pipeline should not depend on the source; only the function
    behind this abstraction needs to change later.
    """
    return generate_sensor_data()


def get_sensor_sequence() -> np.ndarray:
    """Return the current source of engine sensor data.

    Replace the implementation here with read_real_sensor_data() later without
    changing the prediction pipeline or the API contract.
    """
    return generate_sensor_data()
