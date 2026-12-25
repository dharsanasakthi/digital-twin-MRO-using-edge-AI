# Baseline LSTM Results Summary

## Dataset details
- NASA C-MAPSS FD001 dataset
- Sequential sensor measurements from turbofan engine degradation data
- Training sequences generated from the cleaned and RUL-labeled training data
- Validation data kept separate from the training split to monitor generalization
- Test dataset intentionally not used in this evaluation workflow

## Preprocessing summary
- Constant-sensor removal applied during cleaning
- RUL labels generated from the training data according to NASA-style degradation logic
- Sensor data scaled using the training-set scaler
- Time-window sequence generation used to convert multivariate sensor trajectories into LSTM input samples
- Sequence generation and preprocessing were not modified during this evaluation stage

## Model architecture
- Input shape: sequence length x feature dimension
- LSTM layer with 64 units
- Dense hidden layer with 32 ReLU units
- Final Dense regression layer for RUL prediction
- Loss function: Mean Squared Error (MSE)
- Optimizer: Adam
- Metric: MAE
- Early stopping applied based on validation loss

## Training configuration
- Train/validation split performed on the generated training sequences only
- Validation monitoring used for early stopping and model selection
- Batch size: 64
- Epochs: up to 100 with early stopping
- Best weights restored based on validation loss

## Evaluation metrics
| Metric | Value |
|--------|-------|
| MAE    | [To be filled after running the evaluation notebook] |
| RMSE   | [To be filled after running the evaluation notebook] |

## Observations
- The baseline LSTM is designed to learn temporal degradation patterns from the sensor sequence history.
- Training and validation loss curves should be reviewed to assess learning progress and any overfitting risk.
- Actual-versus-predicted RUL plots help assess how well the model follows the degradation trend.
- Error distributions provide a quick view of directional bias and spread in the predictions.

## Limitations
- The baseline model is intentionally simple and may not capture all nonlinear degradation patterns.
- A fixed sequence window length may not be optimal for all engine operating conditions.
- The validation set is limited to the generated training sequences and may not fully reflect unseen degradation patterns.
- Sensor noise and limited examples for certain degradation states can lead to larger errors.

## Possible improvements
- Explore deeper or more robust recurrent architectures
- Tune sequence length and model hyperparameters
- Add validation on additional engine groups or time windows
- Compare different forecasting losses or uncertainty-aware objectives
- Consider attention-based or temporal-convolutional approaches for stronger sequence modeling

## Output files
The evaluation notebook saves the generated artifacts into the project outputs folder:
- outputs/evaluation/evaluation_metrics.csv
- outputs/evaluation/prediction_results.csv
- outputs/evaluation/training_history.png
- outputs/evaluation/actual_vs_predicted_rul.png
- outputs/evaluation/prediction_error_distribution.png
- outputs/evaluation/engine_sequence_rul_trend.png
