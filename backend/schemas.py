"""Request and response schemas for the FastAPI backend.

These models define the exact JSON format accepted by the API and the response
format returned by the prediction endpoint.
"""

from __future__ import annotations

import math
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


class PredictRequest(BaseModel):
    """Request payload for inference.

    sensor_data remains optional to keep the backend compatible with future real-
    sensor integrations and with existing clients that still post a sample array.
    When omitted, the backend generates a realistic sequence via the simulator.
    """

    sensor_data: Optional[List[List[List[float]]]] = Field(
        default=None,
        description="Optional single engine sequence formatted as [ [ [30 x 18 feature values] ] ]",
    )

    @field_validator("sensor_data")
    @classmethod
    def validate_sensor_data(cls, value):
        """Ensure the payload is numeric, finite, and shaped like (1,30,18) when provided."""
        if value is None:
            return value

        if not isinstance(value, list):
            raise ValueError("sensor_data must be a list of time steps.")

        if len(value) != 1:
            raise ValueError("sensor_data must have shape (1, 30, 18).")

        if not isinstance(value[0], list) or len(value[0]) != 30:
            raise ValueError("sensor_data must have 30 timesteps for shape (1, 30, 18).")

        for timestep in value[0]:
            if not isinstance(timestep, list) or len(timestep) != 18:
                raise ValueError("Each timestep must contain exactly 18 sensor features.")

            for feature in timestep:
                if isinstance(feature, bool) or not isinstance(feature, (int, float)):
                    raise ValueError("sensor_data must contain only numeric values.")

                numeric_value = float(feature)
                if not math.isfinite(numeric_value):
                    raise ValueError("sensor_data contains non-finite numeric values.")

        return value


class PredictionResponse(BaseModel):
    """Structured response returned after prediction."""

    predicted_rul: float
    health_status: str
    risk_level: str
    maintenance_recommendation: str
    sensor_data: List[List[List[float]]]
