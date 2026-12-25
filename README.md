# Aircraft Digital Twin for Predictive Maintenance

This project predicts turbofan engine Remaining Useful Life (RUL) using an LSTM trained on NASA C-MAPSS FD001 data.
It includes a FastAPI inference service and a React dashboard; the current sensor inputs and parts of the dashboard are simulated.

## 2. The problem

Engine sensor measurements change as an engine degrades. This project uses sequences of those measurements to estimate how many operating cycles remain before the end of the engine's recorded life. The estimate is intended for a predictive-maintenance demonstration, not operational aircraft maintenance.

## 3. Features

- Load and clean C-MAPSS FD001 data, assign training RUL labels, and build 30-cycle input sequences.
- Train and evaluate a baseline LSTM regressor.
- Serve predictions through a FastAPI service, using generated sensor sequences when no readings are supplied.
- Display RUL, a health category, sensor trends, and maintenance text in a React dashboard.
- Inspect data and model work in Jupyter notebooks and saved evaluation outputs.

The dashboard also shows fleet, flight, and maintenance-history panels populated with simulated values. These are not live operational records.

## 4. Dashboard screenshot

TODO: add a dashboard screenshot at `docs/dashboard-screenshot.png`.

![Dashboard screenshot placeholder](docs/dashboard-screenshot.png)

## 5. Architecture

```mermaid
flowchart LR
    A["NASA C-MAPSS FD001 files"] --> B["Cleaning, RUL labels, scaling, 30-cycle sequences"]
    B --> C["LSTM training and validation"]
    C --> D["Saved model and scaler"]
    D --> E["FastAPI inference"]
    F["Generated sensor sequence or optional request data"] --> E
    E --> G["React dashboard"]
    G --> H["Dashboard simulation overlay"]
```

The scaling step is represented because scaled data and a scaler artifact are present. The repository does not currently contain a working script to reproduce that step; see [How to generate the model and scaler](#10-how-to-generate-the-model-and-scaler).

## 6. Technology stack

Versions below are only shown where pinned in the project manifests.

- **Data and notebooks** (`requirements.txt`): pandas, NumPy, Matplotlib, scikit-learn, Plotly, joblib, Jupyter.
- **Backend** (`backend/requirements.txt`): FastAPI 0.115.0, Uvicorn 0.30.6, Pydantic 2.9.2, TensorFlow 2.21.0, NumPy 2.2.0, scikit-learn 1.5.2.
- **Frontend** (`frontend/package.json`): React 18.3.1, React DOM 18.3.1, React Router, Recharts, Axios, Vite 5.4.10, and the Vite React plugin.

## 7. Dataset

The training and evaluation notebooks and data-loading code use **NASA C-MAPSS FD001**. The project also contains FD002-FD004 source files, but the documented preprocessing and baseline training workflow is for FD001.

Raw C-MAPSS files are present under `MRO dataset/CMaps/`. The loader also checks `dataset/CMAPSS/`. The saved processed CSVs are under `dataset/processed/`.

The cleaning code removes six listed sensor columns and retains operational settings; the resulting model input has 18 features per cycle. RUL labels are generated for the training records. The evaluation notebook uses a random train/validation split of generated training sequences and does not evaluate on the C-MAPSS test set.

## 8. Model and evaluation

The baseline model accepts an input sequence of 30 cycles by 18 features:

- LSTM layer with 64 units
- Dense layer with 32 ReLU units
- One-unit Dense regression output
- Adam optimizer, mean squared error loss, and MAE training metric
- 80/20 split of generated training sequences (`random_state=42`); batch size 64; up to 100 epochs
- Early stopping monitors validation loss with patience 10 and restores the best weights

The saved evaluation results report **MAE 4.4577 cycles** and **RMSE 6.0341 cycles** on 3,547 validation samples. These are validation results, not results on the held-out C-MAPSS test set.

## 9. Setup and run

Commands below use PowerShell from the project root. The supplied `start_project.py` launcher expects a virtual environment at `.venv312` and starts the backend on port 8000 and Vite on port 5173.

### Backend

Create the environment and install both sets of Python dependencies:

```powershell
py -3.12 -m venv .venv312
.\.venv312\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
pip install -r backend\requirements.txt
```

Start the API from the project root:

```powershell
python -m uvicorn backend.app:app --reload
```

At startup the API loads `outputs/models/baseline_lstm_model.keras` and `outputs/models/scaler.pkl`. Both files must exist at those paths.

### Frontend

In a second terminal:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal (configured for port 5173). To use the Windows launcher instead, first install dependencies as above, then run `.\start_project.bat` from the project root.

## 10. How to generate the model and scaler

The current training script consumes prebuilt arrays; it does not build the complete data-preparation pipeline:

1. Put the raw FD001 files in `dataset/CMAPSS/` or use the included `MRO dataset/CMaps/` copy.
2. Run `python preprocessing\clean_data.py` to create `train_clean.csv` and `test_clean.csv`.
3. Run `python preprocessing\generate_rul.py` to create `train_with_rul.csv`.
4. The next step requires `train_scaled.csv` and a fitted scaler. Those files already exist under `dataset/processed/` and `outputs/models/scaler.pkl`, but `preprocessing/scale_features.py` is empty. There is no working scaler-generation step in the repository.
5. With `train_scaled.csv` available, run `python preprocessing\create_sequences.py` to create `outputs/data/X_train.npy` and `y_train.npy`.
6. Run `python train_baseline.py` to train and save `outputs/models/baseline_lstm_model.keras` and `outputs/models/lstm_training_history.pkl`. This script also saves the validation arrays.
7. The `notebooks/Model_Evaluation.ipynb` notebook evaluates the saved model against those validation arrays.

The backend needs both the saved model and the pickled scaler. The scaler file is currently present, but regenerating it from the raw data is not reproducible with the checked-in code. **TODO:** implement and document scaler fitting/export, including use of the same feature columns and fitted scaler at inference time.

## 11. API endpoints

The FastAPI application exposes:

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/` | Returns API status and `model_loaded: true`. |
| `GET` | `/health` | Returns backend health and the TensorFlow version. |
| `POST` | `/predict` | Runs RUL inference and returns `predicted_rul`, `health_status`, `risk_level`, `maintenance_recommendation`, and `sensor_data`. |

`POST /predict` accepts an optional JSON body with `sensor_data` shaped `(1, 30, 18)`. If omitted, the backend generates a synthetic sequence. The API assigns health and risk categories from the predicted RUL.

## 12. Repository structure

```text
.
├── backend/                  # FastAPI app, routes, schemas, model loader, sensor generator
├── dataset/
│   ├── CMAPSS/                # Alternate raw-data location checked by the loader
│   └── processed/             # Cleaned, scaled, and RUL-labeled CSVs
├── evaluation/                # Present directory; currently empty
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── simulations/
│   ├── package.json
│   └── vite.config.js
├── models/                    # Present directory; currently empty
├── MRO dataset/CMaps/         # Raw C-MAPSS files, including FD001-FD004
├── notebooks/                 # EDA, sequence inspection, training, evaluation
├── outputs/
│   ├── data/                  # Training and validation sequence arrays
│   ├── evaluation/            # Metrics, predictions, plots, and summary
│   ├── figures/
│   ├── models/                # LSTM model, training history, scaler
│   └── reports/
├── preprocessing/             # Loading, cleaning, RUL labels, sequences; scaler script is empty
├── utils/                     # Present directory; currently empty
├── main.py                    # Placeholder entry point
├── requirements.txt
├── start_project.bat
├── start_project.py
└── train_baseline.py
```

## 13. Limitations

- The dataset consists of simulated turbofan degradation records; it is not live aircraft telemetry.
- The backend generates synthetic sensor data when `/predict` receives no readings.
- The React prediction hook applies a separate random simulation to the backend response. As a result, displayed RUL, status, risk, and related dashboard values should not be treated as the raw LSTM prediction.
- Fleet counts, flight details, maintenance history, and some other dashboard panels are generated simulation data.
- The saved MAE and RMSE describe the validation split only. The test set is not used in the current evaluation notebook.
- Scaler generation is missing, so reproducing all preprocessing and rebuilding the exact inference scaler from raw files is not currently documented by executable code.
- The model and dashboard are a demonstration, not a certified maintenance or flight-safety system.

## 14. Team and my contribution

- Team: TODO
- My contribution: TODO

## TODOs for the project owner

- Add a real dashboard screenshot at `docs/dashboard-screenshot.png` or update the placeholder path.
- Fill in the team and personal contribution details.
- Implement and document the scaler-generation step so preprocessing, training, and backend inference can be reproduced from raw FD001 data.
