"""FastAPI application entry point.

This file wires together the routes, startup logic, and CORS configuration for
serving the predictive maintenance backend. The app loads the trained model and
scaler once at startup so requests do not pay the cost of reinitialization.
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .model_loader import load_artifacts
from .routes import router
from .schemas import PredictRequest

app = FastAPI(
    title="Digital Twin Predictive Maintenance API",
    version="1.0.0",
    description="FastAPI backend for Remaining Useful Life prediction using the saved LSTM model.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    """Load the model and scaler exactly once when the application starts."""
    load_artifacts()


app.include_router(router)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
