"""Generate sliding-window sequence samples for the NASA C-MAPSS FD001 training set.

This module intentionally performs only sequence creation. It does not train a
model, build an LSTM, augment data, perform feature selection, or change the
scaling that has already been applied to the dataset.

Each engine is processed independently. For a window size of 30, the sequence
for cycles 1 to 30 predicts the RUL value at cycle 30, the next sequence for
cycles 2 to 31 predicts the RUL at cycle 31, and so on.
"""

from __future__ import annotations

import logging
import sys
from pathlib import Path
from typing import List, Tuple

import numpy as np
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
)

WINDOW_SIZE = 30


def get_project_root() -> Path:
    """Return the project root directory."""
    return PROJECT_ROOT


def ensure_output_directories() -> None:
    """Create the output directory used to store generated sequence arrays."""
    output_dir = get_project_root() / "outputs" / "data"
    output_dir.mkdir(parents=True, exist_ok=True)


def load_scaled_train_data(filename: str) -> pd.DataFrame:
    """Load the scaled training dataset and validate required columns."""
    file_path = get_project_root() / "dataset" / "processed" / filename
    if not file_path.exists():
        raise FileNotFoundError(f"Required file not found: {file_path}")

    try:
        df = pd.read_csv(file_path)
    except Exception as exc:  # pragma: no cover - defensive error handling
        raise ValueError(f"Failed to read dataset '{file_path}': {exc}") from exc

    if df.empty:
        raise ValueError(f"Dataset '{file_path}' is empty.")

    required_columns = {"engine_id", "cycle", "RUL"}
    missing = required_columns - set(df.columns)
    if missing:
        raise ValueError(
            f"Dataset '{file_path}' is missing required columns: {sorted(missing)}"
        )

    return df


def get_feature_columns(df: pd.DataFrame) -> List[str]:
    """Return scaled operational-setting and sensor columns used as features."""
    excluded = {"engine_id", "cycle", "RUL"}
    feature_columns = [
        col for col in df.columns if col not in excluded and col.startswith(("operational_setting_", "sensor_"))
    ]

    if not feature_columns:
        raise ValueError("No feature columns were found for sequence generation.")

    return feature_columns


def build_sequences_for_engine(engine_df: pd.DataFrame, feature_columns: List[str], window_size: int = WINDOW_SIZE) -> Tuple[np.ndarray, np.ndarray]:
    """Create sliding-window feature sequences and target labels for one engine.

    For engine data sorted by cycle, each window covers the previous 'window_size'
    cycles. The target label is the RUL value for the last cycle in the window.
    """
    if len(engine_df) < window_size:
        return np.empty((0, window_size, len(feature_columns))), np.empty((0,))

    sequences = []
    labels = []

    for idx in range(len(engine_df) - window_size + 1):
        window = engine_df.iloc[idx : idx + window_size][feature_columns].to_numpy()
        target_rul = engine_df.iloc[idx + window_size - 1]["RUL"]

        sequences.append(window)
        labels.append(target_rul)

    return np.asarray(sequences, dtype=np.float64), np.asarray(labels, dtype=np.float64)


def generate_sequences(df: pd.DataFrame, window_size: int = WINDOW_SIZE) -> Tuple[np.ndarray, np.ndarray]:
    """Generate all sliding-window sequences across all engines in the training set."""
    feature_columns = get_feature_columns(df)

    all_X = []
    all_y = []

    for _, engine_df in df.groupby("engine_id", sort=True):
        engine_df = engine_df.sort_values("cycle").copy()
        engine_X, engine_y = build_sequences_for_engine(engine_df, feature_columns, window_size=window_size)

        if engine_X.size > 0:
            all_X.append(engine_X)
            all_y.append(engine_y)

    if not all_X:
        raise ValueError("No sequences were generated from the training dataset.")

    X_train = np.concatenate(all_X, axis=0)
    y_train = np.concatenate(all_y, axis=0)
    return X_train, y_train


def save_numpy_array(array: np.ndarray, output_name: str) -> Path:
    """Save a NumPy array to the outputs/data directory."""
    output_dir = get_project_root() / "outputs" / "data"
    output_dir.mkdir(parents=True, exist_ok=True)
    output_path = output_dir / output_name
    np.save(output_path, array)
    logging.info("Saved %s to %s", output_name, output_path)
    return output_path


def print_sequence_summary(X_train: np.ndarray, y_train: np.ndarray, window_size: int) -> None:
    """Print a summary of the generated sequences for verification."""
    print(f"\n{'=' * 80}")
    print("SEQUENCE GENERATION SUMMARY")
    print(f"{'=' * 80}")
    print(f"Number of generated sequences: {len(X_train)}")
    print(f"X shape: {X_train.shape}")
    print(f"y shape: {y_train.shape}")
    print(f"Number of features: {X_train.shape[2]}")
    print(f"Window size: {window_size}")


def main() -> None:
    """Load the scaled training dataset and generate sliding-window sequences."""
    try:
        ensure_output_directories()
        logging.info("Loading scaled training dataset...")
        train_df = load_scaled_train_data("train_scaled.csv")

        X_train, y_train = generate_sequences(train_df, window_size=WINDOW_SIZE)

        X_path = save_numpy_array(X_train, "X_train.npy")
        y_path = save_numpy_array(y_train, "y_train.npy")

        print_sequence_summary(X_train, y_train, WINDOW_SIZE)

        logging.info("Sequence generation complete. Saved X to %s", X_path)
        logging.info("Sequence generation complete. Saved y to %s", y_path)

    except FileNotFoundError as exc:
        logging.error("Missing required file: %s", exc)
        raise
    except ValueError as exc:
        logging.error("Invalid data encountered during sequence generation: %s", exc)
        raise
    except Exception as exc:  # pragma: no cover - defensive error handling
        logging.error("Unexpected error during sequence generation: %s", exc)
        raise


if __name__ == "__main__":
    main()
