from pathlib import Path
import pickle

import numpy as np
from sklearn.model_selection import train_test_split
from tensorflow.keras import Sequential
from tensorflow.keras.callbacks import EarlyStopping
from tensorflow.keras.layers import LSTM, Dense

PROJECT_ROOT = Path(__file__).resolve().parent

X_train = np.load(PROJECT_ROOT / 'outputs' / 'data' / 'X_train.npy')
y_train = np.load(PROJECT_ROOT / 'outputs' / 'data' / 'y_train.npy')

X_train_split, X_val, y_train_split, y_val = train_test_split(
    X_train,
    y_train,
    test_size=0.2,
    random_state=42,
)

validation_dir = PROJECT_ROOT / 'outputs' / 'data'
validation_dir.mkdir(parents=True, exist_ok=True)
np.save(validation_dir / 'X_val.npy', X_val)
np.save(validation_dir / 'y_val.npy', y_val)

input_shape = (30, 18)
model = Sequential([
    LSTM(64, input_shape=input_shape),
    Dense(32, activation='relu'),
    Dense(1),
])

model.compile(
    optimizer='adam',
    loss='mse',
    metrics=['mae'],
)

early_stopping = EarlyStopping(
    monitor='val_loss',
    patience=10,
    restore_best_weights=True,
)

history = model.fit(
    X_train_split,
    y_train_split,
    validation_data=(X_val, y_val),
    epochs=100,
    batch_size=64,
    callbacks=[early_stopping],
    verbose=0,
)

model_dir = PROJECT_ROOT / 'outputs' / 'models'
model_dir.mkdir(parents=True, exist_ok=True)

model_path = model_dir / 'baseline_lstm_model.keras'
model.save(model_path)

history_path = model_dir / 'lstm_training_history.pkl'
with open(history_path, 'wb') as file:
    pickle.dump(history.history, file)

final_training_loss = history.history['loss'][-1]
final_validation_loss = history.history['val_loss'][-1]

print('MODEL TRAINING COMPLETE')
print('Model path:')
print(model_path)
print('Validation shape:')
print(X_val.shape)
print('Final training loss:')
print(final_training_loss)
print('Final validation loss:')
print(final_validation_loss)
