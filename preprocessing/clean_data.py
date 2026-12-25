"""Clean the NASA C-MAPSS FD001 dataset by removing constant sensors only.

This module is intentionally limited to a minimal cleaning step identified during
exploratory data analysis (EDA). It does not perform normalization, scaling,
feature engineering, feature selection, or model training.

The purpose is to create a cleaned dataset for later analysis stages while
preserving all operational settings and keeping sensor_6 even though it has
very low variance.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Iterable, List, Tuple

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from preprocessing.load_dataset import load_cmapss_dataset


CONSTANT_SENSORS_TO_REMOVE: List[str] = [
    "sensor_1",
    "sensor_5",
    "sensor_10",
    "sensor_16",
    "sensor_18",
    "sensor_19",
]


def get_project_root() -> Path:
    """Return the project root directory for reliable file access."""
    return Path(__file__).resolve().parents[1]


def get_processed_output_dir() -> Path:
    """Create and return the directory used to store cleaned datasets."""
    output_dir = get_project_root() / "dataset" / "processed"
    output_dir.mkdir(parents=True, exist_ok=True)
    return output_dir


def remove_constant_sensors(
    df: pd.DataFrame,
    columns_to_remove: Iterable[str] | None = None,
) -> Tuple[pd.DataFrame, List[str]]:
    """Remove the EDA-identified constant sensors from a DataFrame.

    Parameters
    ----------
    df : pd.DataFrame
        Raw C-MAPSS DataFrame.
    columns_to_remove : Iterable[str] | None, optional
        List of sensor names to remove. Defaults to the constant-sensor list.

    Returns
    -------
    Tuple[pd.DataFrame, List[str]]
        The cleaned DataFrame and the list of removed columns actually present.
    """
    if columns_to_remove is None:
        columns_to_remove = CONSTANT_SENSORS_TO_REMOVE

    columns_to_remove = list(columns_to_remove)
    existing_columns = [column for column in columns_to_remove if column in df.columns]
    missing_columns = [column for column in columns_to_remove if column not in df.columns]

    if missing_columns:
        print(
            "Warning: the following constant sensors were not found in the dataset and were ignored: "
            f"{missing_columns}"
        )

    cleaned_df = df.drop(columns=existing_columns, errors="ignore")
    return cleaned_df, existing_columns


def print_cleaning_summary(
    dataset_name: str,
    original_df: pd.DataFrame,
    cleaned_df: pd.DataFrame,
    removed_columns: List[str],
) -> None:
    """Print a concise summary of the original and cleaned dataset."""
    print(f"\n{'=' * 80}")
    print(f"DATASET CLEANING SUMMARY: {dataset_name}")
    print(f"{'=' * 80}")
    print(f"Original dataset shape: {original_df.shape}")
    print(f"Cleaned dataset shape: {cleaned_df.shape}")
    print(f"Remaining columns: {list(cleaned_df.columns)}")
    print(f"Removed columns: {removed_columns}")


def save_cleaned_dataset(df: pd.DataFrame, filename: str) -> Path:
    """Save a cleaned dataset to the processed directory.

    Parameters
    ----------
    df : pd.DataFrame
        Cleaned dataset to save.
    filename : str
        File name for the output CSV.

    Returns
    -------
    Path
        Full path to the saved CSV file.
    """
    output_dir = get_processed_output_dir()
    output_path = output_dir / filename
    df.to_csv(output_path, index=False)
    return output_path


def clean_dataset_pair(train_filename: str, test_filename: str) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Load and clean the training and test datasets.

    This function intentionally performs only the constant-sensor cleanup step.
    It does not modify operational settings, generate RUL labels, or scale the data.
    """
    train_df = load_cmapss_dataset(train_filename)
    test_df = load_cmapss_dataset(test_filename)

    cleaned_train_df, removed_train_columns = remove_constant_sensors(train_df)
    cleaned_test_df, removed_test_columns = remove_constant_sensors(test_df)

    if removed_train_columns != removed_test_columns:
        print(
            "Warning: removed column sets differ between train and test datasets. "
            "This is unusual and should be reviewed if the source files change."
        )

    print_cleaning_summary("train_FD001.txt", train_df, cleaned_train_df, removed_train_columns)
    print_cleaning_summary("test_FD001.txt", test_df, cleaned_test_df, removed_test_columns)

    train_path = save_cleaned_dataset(cleaned_train_df, "train_clean.csv")
    test_path = save_cleaned_dataset(cleaned_test_df, "test_clean.csv")

    print(f"\nSaved cleaned train dataset to: {train_path}")
    print(f"Saved cleaned test dataset to: {test_path}")

    return cleaned_train_df, cleaned_test_df


def main() -> None:
    """Run the constant-sensor cleaning workflow for FD001 training and test data."""
    try:
        clean_dataset_pair("train_FD001.txt", "test_FD001.txt")
    except FileNotFoundError as exc:
        raise FileNotFoundError(
            "Could not find the required C-MAPSS dataset files. Ensure they are placed under "
            "dataset/CMAPSS/ or the legacy MRO dataset directory."
        ) from exc
    except ValueError as exc:
        raise ValueError(f"Dataset loading failed during cleaning: {exc}") from exc


if __name__ == "__main__":
    main()
