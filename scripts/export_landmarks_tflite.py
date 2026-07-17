#!/usr/bin/env python3
"""
Step 2 of retrain — train Conv1D classifier and export landmarks.tflite.

Reads X_data.npy / y_data.npy, trains, prints test accuracy, writes to home folder.
Run: python scripts/export_landmarks_tflite.py
"""

from __future__ import annotations

from pathlib import Path

import numpy as np

from landmark_utils import mirror_frame, normalize_sequence
from wlasl_vocab import TARGET_CLASSES

HOME = Path(r"C:\Users\Hassaan Okarci")
X_PATH = HOME / "X_data.npy"
Y_PATH = HOME / "y_data.npy"
OUT = HOME / "landmarks.tflite"


def stratified_split(
    X: np.ndarray, y: np.ndarray, test_size: float = 0.2, seed: int = 42
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    train_idx: list[int] = []
    test_idx: list[int] = []
    for class_id in np.unique(y):
        idx = np.where(y == class_id)[0]
        rng.shuffle(idx)
        n_test = max(1, int(round(len(idx) * test_size)))
        test_idx.extend(idx[:n_test].tolist())
        train_idx.extend(idx[n_test:].tolist())
    train_idx = np.array(train_idx, dtype=np.int64)
    test_idx = np.array(test_idx, dtype=np.int64)
    return X[train_idx], X[test_idx], y[train_idx], y[test_idx]


def balanced_class_weights(y_train: np.ndarray, num_classes: int) -> dict[int, float]:
    counts = np.bincount(y_train.astype(int), minlength=num_classes).astype(np.float64)
    total = float(len(y_train))
    weights = total / (num_classes * np.maximum(counts, 1.0))
    return {i: float(weights[i]) for i in range(num_classes)}


def augment_batch(X: np.ndarray, y: np.ndarray, rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
  """Noise + mirror augmentation for training."""
  n = len(X)
  pick = rng.choice(n, size=n, replace=True)
  X_aug = X[pick].copy()
  y_aug = y[pick].copy()
  for i in range(n):
    if rng.random() < 0.5:
      for t in range(X_aug.shape[1]):
        X_aug[i, t] = mirror_frame(X_aug[i, t])
    X_aug[i] += rng.normal(0, 0.03, X_aug[i].shape).astype(np.float32)
  return X_aug, y_aug


def _import_tensorflow():
    try:
        import tensorflow as tf

        return tf
    except Exception as exc:
        msg = str(exc)
        if "numpy" in msg.lower() or "h5py" in msg.lower() or "pandas" in msg.lower():
            raise SystemExit(
                "Python package mismatch (NumPy 2 vs Anaconda packages).\n\n"
                "Recommended — use project venv:\n"
                "  powershell -ExecutionPolicy Bypass -File .\\scripts\\setup-ml-env.ps1\n"
                "  .\\.venv-ml\\Scripts\\activate\n"
                "  python scripts\\export_landmarks_tflite.py\n\n"
                "Or pin NumPy 1.x in base env:\n"
                '  pip install "numpy>=1.26.4,<2" --force-reinstall\n'
                "  pip install --force-reinstall h5py tensorflow scikit-learn opencv-python"
            ) from exc
        raise


def main() -> None:
    tf = _import_tensorflow()

    if not X_PATH.exists():
        raise SystemExit(f"Missing {X_PATH}. Run scripts/extract_landmarks_tflite.py first.")

    X = np.load(X_PATH).astype(np.float32)
    y = np.load(Y_PATH) if Y_PATH.exists() else None
    if y is None:
        raise SystemExit(f"Missing {Y_PATH}")

    num_classes = len(TARGET_CLASSES)
    max_label = int(y.max())
    if max_label >= num_classes:
        raise SystemExit(
            f"y labels go up to {max_label} but TARGET_CLASSES has {num_classes} entries. "
            "Re-run extract_landmarks_tflite.py."
        )

    # Re-normalize in case data was saved before normalization was added.
    X = np.stack([normalize_sequence(seq) for seq in X], axis=0)

    print("Data shape", X.shape, "classes", num_classes)
    X_train, X_test, y_train, y_test = stratified_split(X, y, test_size=0.2, seed=42)

    rng = np.random.default_rng(42)
    X_aug1, y_aug1 = augment_batch(X_train, y_train, rng)
    X_aug2, y_aug2 = augment_batch(X_train, y_train, rng)
    X_train = np.concatenate([X_train, X_aug1, X_aug2], axis=0)
    y_train = np.concatenate([y_train, y_aug1, y_aug2], axis=0)

    # Conv1D — exports cleanly to TFLite on device.
    inputs = tf.keras.layers.Input(shape=(30, 63))
    x = tf.keras.layers.Conv1D(96, 3, padding="same", activation="relu")(inputs)
    x = tf.keras.layers.BatchNormalization()(x)
    x = tf.keras.layers.Conv1D(96, 3, padding="same", activation="relu")(x)
    x = tf.keras.layers.MaxPooling1D(2)(x)
    x = tf.keras.layers.Conv1D(128, 3, padding="same", activation="relu")(x)
    x = tf.keras.layers.BatchNormalization()(x)
    x = tf.keras.layers.Conv1D(128, 3, padding="same", activation="relu")(x)
    x = tf.keras.layers.GlobalAveragePooling1D()(x)
    x = tf.keras.layers.Dense(160, activation="relu")(x)
    x = tf.keras.layers.Dropout(0.45)(x)
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax")(x)
    model = tf.keras.Model(inputs, outputs)

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    callbacks = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_accuracy", patience=12, restore_best_weights=True
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_loss", factor=0.5, patience=4, min_lr=1e-5
        ),
    ]

    class_weight = balanced_class_weights(y_train, num_classes)

    model.fit(
        X_train,
        y_train,
        epochs=100,
        batch_size=24,
        validation_data=(X_test, y_test),
        callbacks=callbacks,
        class_weight=class_weight,
        verbose=1,
    )

    _, acc = model.evaluate(X_test, y_test, verbose=0)
    print(f"Test accuracy: {acc * 100:.1f}%")

    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.target_spec.supported_ops = [tf.lite.OpsSet.TFLITE_BUILTINS]
    converter.optimizations = [tf.lite.Optimize.DEFAULT]
    tflite_model = converter.convert()
    OUT.write_bytes(tflite_model)
    print(f"Wrote {OUT} ({len(tflite_model) / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
