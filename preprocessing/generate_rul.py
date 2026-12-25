"""Generate NASA C-MAPSS RUL labels for the cleaned training dataset.

This module is intentionally limited to the creation of Remaining Useful Life
(RUL) targets for the training set only. It does not normalize, scale,
create sequences, or train a model.

The official NASA method is used:
    RUL = Maximum Cycle of that Engine - Current Cycle

The last valid cycle of each engine receives RUL = 0.
"""

from __future__ import annotations

import logging
import sys
from pathlib import Path
from typing import Tuple

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
)


def get_project_root() -> Path:
    """Return the project root directory."""
    return PROJECT_ROOT


def get_processed_data_path(filename: str) -> Path:
    """Return the full path for a file inside dataset/processed."""
    file_path = get_project_root() / "dataset" / "processed" / filename
    if not file_path.exists():
        raise FileNotFoundError(
            f"Required file not found: {file_path}. "
            "Please ensure the cleaned dataset has been created first."
        )
    return file_path


def load_clean_dataset(filename: str) -> pd.DataFrame:
    """Load a processed CSV dataset with validation checks."""
    file_path = get_processed_data_path(filename)

    try:
        df = pd.read_csv(file_path)
    except Exception as exc:  # pragma: no cover - defensive error handling
        raise ValueError(f"Failed to read dataset '{file_path}': {exc}") from exc

    if df.empty:
        raise ValueError(f"Dataset '{file_path}' is empty.")

    required_columns = {"engine_id", "cycle"}
    missing = required_columns - set(df.columns)
    if missing:
        raise ValueError(
            f"Dataset '{file_path}' is missing required columns: {sorted(missing)}"
        )

    return df


def compute_rul_for_engine(df: pd.DataFrame) -> pd.DataFrame:
    """Compute RUL using the official NASA C-MAPSS formula for a DataFrame."""
    if "engine_id" not in df.columns or "cycle" not in df.columns:
        raise ValueError("Input DataFrame must contain 'engine_id' and 'cycle' columns.")

    if df.empty:
        raise ValueError("Cannot compute RUL on an empty DataFrame.")

    max_cycle_per_engine = df.groupby("engine_id")["cycle"].transform("max")
    df = df.copy()
    df["RUL"] = max_cycle_per_engine - df["cycle"]

    # The official NASA formulation yields RUL = 0 for the last cycle of each engine.
    # This is already satisfied by the formula when the current cycle equals the maximum.
    return df


def print_rul_summary(df: pd.DataFrame) -> None:
    """Print a brief summary of the generated RUL labels."""
    print(f"\n{'=' * 80}")
    print("RUL SUMMARY")
    print(f"{'=' * 80}")
    print("First 10 rows:\n", df.head(10).to_string(index=False))
    print("\nLast 10 rows:\n", df.tail(10).to_string(index=False))
    print(f"\nMinimum RUL: {df['RUL'].min()}")
    print(f"Maximum RUL: {df['RUL'].max()}")
    print(f"Average RUL: {df['RUL'].mean():.4f}")


def save_dataset(df: pd.DataFrame, output_filename: str) -> Path:
    """Save the DataFrame to the processed directory."""
    output_dir = get_project_root() / "dataset" / "processed"
    output_dir.mkdir(parents=True, exist_ok=True)

    output_path = output_dir / output_filename
    df.to_csv(output_path, index=False)
    logging.info("Saved dataset to %s", output_path)
    return output_path


def main() -> None:
    """Generate RUL labels for the cleaned training dataset only."""
    try:
        logging.info("Loading cleaned training dataset...")
        train_df = load_clean_dataset("train_clean.csv")

        logging.info("Computing RUL using the NASA C-MAPSS formula...")
        train_with_rul = compute_rul_for_engine(train_df)

        print_rul_summary(train_with_rul)

        output_path = save_dataset(train_with_rul, "train_with_rul.csv")
        logging.info("RUL generation completed successfully. Output: %s", output_path)

    except FileNotFoundError as exc:
        logging.error("Missing dataset file: %s", exc)
        raise
    except ValueError as exc:
        logging.error("Invalid dataset encountered: %s", exc)
        raise
    except Exception as exc:  # pragma: no cover - defensive error handling
        logging.error("Unexpected error while generating RUL labels: %s", exc)
        raise


if __name__ == "__main__":
    main()
