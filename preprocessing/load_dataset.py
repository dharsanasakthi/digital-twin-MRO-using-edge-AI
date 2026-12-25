"""Load and inspect the NASA C-MAPSS FD001 dataset.

This script intentionally performs only data loading and dataset inspection.
It does not preprocess the data, scale features, or train any model.

The NASA C-MAPSS files have no header row and are separated by whitespace.
We therefore assign the official column names manually for readability and
professional analysis.
"""

from __future__ import annotations

from pathlib import Path
from typing import List

import pandas as pd


# Official NASA C-MAPSS FD001 column naming convention.
# The dataset contains 3 operational settings and 21 sensor measurements.
COLUMN_NAMES: List[str] = [
    "engine_id",
    "cycle",
    "operational_setting_1",
    "operational_setting_2",
    "operational_setting_3",
    *[f"sensor_{idx}" for idx in range(1, 22)],
]


def find_dataset_file(filename: str) -> Path:
    """Locate a C-MAPSS file in the project structure.

    The raw NASA files are stored under dataset/CMAPSS by convention, but this
    project may also include them in a workspace folder named MRO dataset/CMaps.
    We support both locations to make the script robust during setup.
    """
    project_root = Path(__file__).resolve().parents[1]

    candidate_paths = [
        project_root / "dataset" / "CMAPSS" / filename,
        project_root / "MRO dataset" / "CMaps" / filename,
    ]

    for path in candidate_paths:
        if path.exists():
            return path

    raise FileNotFoundError(
        f"Could not find '{filename}' in the expected dataset locations. "
        f"Checked: {[str(path) for path in candidate_paths]}"
    )


def load_cmapss_dataset(filename: str) -> pd.DataFrame:
    """Load a NASA C-MAPSS time-series dataset from a whitespace-separated file."""
    file_path = find_dataset_file(filename)

    df = pd.read_csv(
        file_path,
        sep=r"\s+",
        header=None,
        engine="python",
    )

    # Remove any empty columns if the file contains trailing blank fields.
    df = df.dropna(axis=1, how="all")

    # Assign the official NASA column names.
    if len(df.columns) != len(COLUMN_NAMES):
        raise ValueError(
            f"Unexpected column count for {filename}: expected {len(COLUMN_NAMES)}, "
            f"got {len(df.columns)}. The file may not match the standard C-MAPSS FD001 format."
        )

    df.columns = COLUMN_NAMES
    return df


def load_rul_dataset(filename: str) -> pd.DataFrame:
    """Load the NASA C-MAPSS RUL file for each engine."""
    file_path = find_dataset_file(filename)

    # The RUL file contains one value per engine, typically in the form:
    # engine_id, RUL
    # or sometimes only the RUL values depending on the source format.
    raw_df = pd.read_csv(file_path, sep=r"\s+", header=None, engine="python")
    raw_df = raw_df.dropna(axis=1, how="all")

    if raw_df.shape[1] == 1:
        raw_df.columns = ["RUL"]
    elif raw_df.shape[1] == 2:
        raw_df.columns = ["engine_id", "RUL"]
    else:
        raise ValueError(
            f"Unexpected RUL file structure for {filename}: {raw_df.shape[1]} columns."
        )

    return raw_df


def print_dataset_summary(df: pd.DataFrame, dataset_name: str) -> None:
    """Display the main dataset statistics for a C-MAPSS dataset."""
    print(f"\n{'=' * 80}")
    print(f"DATASET SUMMARY: {dataset_name}")
    print(f"{'=' * 80}")
    print(f"Shape: {df.shape}")
    print("\nFirst 5 rows:\n", df.head().to_string(index=False))
    print("\nLast 5 rows:\n", df.tail().to_string(index=False))
    print(f"\nNumber of engines: {df['engine_id'].nunique()}")
    print(f"Maximum cycles per engine: {df.groupby('engine_id')['cycle'].max().max()}")
    print("\nData types:\n", df.dtypes)
    print("\nMissing values:\n", df.isnull().sum())

    # Operational settings are columns 3 to 5 in the official layout.
    operational_settings = [
        col for col in df.columns if col.startswith("operational_setting_")
    ]
    print(f"\nNumber of operational settings: {len(operational_settings)}")

    sensors = [col for col in df.columns if col.startswith("sensor_")]
    print(f"Number of sensors: {len(sensors)}")


def explain_columns() -> None:
    """Print a detailed explanation of each official NASA C-MAPSS FD001 column."""
    print(f"\n{'=' * 80}")
    print("COLUMN EXPLANATIONS")
    print(f"{'=' * 80}")

    print(
        "- engine_id: Unique identifier for each engine unit. This distinguishes among "
        "individual engines in the dataset."
    )
    print(
        "- cycle: Operational cycle count for the engine. This is the time progression variable "
        "used to observe degradation over operating life."
    )
    print(
        "- operational_setting_1: First operational setting or control variable used during the engine run. "
        "It records a non-sensor operational condition."
    )
    print(
        "- operational_setting_2: Second operational setting. It complements the first and third settings "
        "to describe the engine's operating regime."
    )
    print(
        "- operational_setting_3: Third operational setting. This represents another operating condition "
        "used in the simulation and measurement process."
    )

    sensor_descriptions = {
        "sensor_1": "Fan inlet temperature (T2)",
        "sensor_2": "Total temperature at the low-pressure compressor outlet (T24)",
        "sensor_3": "Total temperature at the high-pressure compressor outlet (T30)",
        "sensor_4": "Total temperature at the low-pressure turbine outlet (T50)",
        "sensor_5": "Fan inlet pressure (P2)",
        "sensor_6": "Bypass duct pressure (P15)",
        "sensor_7": "High-pressure compressor outlet pressure (P30)",
        "sensor_8": "Physical fan speed (Nf)",
        "sensor_9": "Physical core speed (Nc)",
        "sensor_10": "Engine pressure ratio (EPR)",
        "sensor_11": "Static pressure at high-pressure compressor outlet (Ps30)",
        "sensor_12": "Burner fuel-air ratio (phi)",
        "sensor_13": "Corrected fan speed (NRf)",
        "sensor_14": "Corrected core speed (NRc)",
        "sensor_15": "Bypass ratio (BPR)",
        "sensor_16": "Burner fuel-air ratio (farB)",
        "sensor_17": "Bleed enthalpy (htBleed)",
        "sensor_18": "Demanded fan speed (NF_dmd)",
        "sensor_19": "Demanded corrected fan speed (PCNfR_dmd)",
        "sensor_20": "HPT coolant bleed flow (W31)",
        "sensor_21": "LPT coolant bleed flow (W32)",
    }

    for sensor_name in [f"sensor_{idx}" for idx in range(1, 22)]:
        print(f"- {sensor_name}: {sensor_descriptions[sensor_name]}.")

    print(
        "\nNote: These sensor values represent simulated health-related measurements used to track "
        "engine degradation over time. They are not yet preprocessed or normalized in this script."
    )


def print_rul_summary(rul_df: pd.DataFrame) -> None:
    """Display the RUL file summary with a simple, readable format."""
    print(f"\n{'=' * 80}")
    print("RUL DATA SUMMARY")
    print(f"{'=' * 80}")
    print(f"Shape: {rul_df.shape}")
    print("\nFirst 5 rows:\n", rul_df.head().to_string(index=False))
    print("\nLast 5 rows:\n", rul_df.tail().to_string(index=False))
    print("\nData types:\n", rul_df.dtypes)
    print("\nMissing values:\n", rul_df.isnull().sum())

    if "RUL" in rul_df.columns:
        print(f"\nRUL statistics:\n{rul_df['RUL'].describe().to_string()}")


def main() -> None:
    """Load the NASA C-MAPSS FD001 dataset and print inspection summaries."""
    train_df = load_cmapss_dataset("train_FD001.txt")
    test_df = load_cmapss_dataset("test_FD001.txt")
    rul_df = load_rul_dataset("RUL_FD001.txt")

    print_dataset_summary(train_df, "train_FD001.txt")
    print_dataset_summary(test_df, "test_FD001.txt")
    print_rul_summary(rul_df)
    explain_columns()


if __name__ == "__main__":
    main()
