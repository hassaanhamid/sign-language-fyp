#!/usr/bin/env python3
"""Re-export mobile Conv1D model (30, 63) -> landmarks.tflite from X_data.npy"""

from pathlib import Path
import numpy as np

HOME = Path(r"C:\Users\Hassaan Okarci")
X_PATH = HOME / "X_data.npy"
Y_PATH = HOME / "y_data.npy"
OUT = HOME / "landmarks.tflite"

CLASSES = [
    "book", "drink", "computer", "before", "chair", "go", "who", "son", "cool", "finish"
]


def main() -> None:
    import tensorflow as tf
    from sklearn.model_selection import train_test_split

    if not X_PATH.exists():
        raise SystemExit(f"Missing {X_PATH}. Run wlasl to npy.ipynb first.")

    X = np.load(X_PATH).astype(np.float32)
    y = np.load(Y_PATH) if Y_PATH.exists() else None
    if y is None:
        raise SystemExit(f"Missing {Y_PATH}")

    print("Data shape", X.shape)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(30, 63)),
        tf.keras.layers.Conv1D(32, 3, activation="relu"),
        tf.keras.layers.MaxPooling1D(2),
        tf.keras.layers.Conv1D(64, 3, activation="relu"),
        tf.keras.layers.MaxPooling1D(2),
        tf.keras.layers.GlobalAveragePooling1D(),
        tf.keras.layers.Dense(64, activation="relu"),
        tf.keras.layers.Dropout(0.3),
        tf.keras.layers.Dense(len(CLASSES), activation="softmax"),
    ])
    model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
    model.fit(X_train, y_train, epochs=40, batch_size=16, validation_data=(X_test, y_test), verbose=1)

    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.target_spec.supported_ops = [tf.lite.OpsSet.TFLITE_BUILTINS]
    converter.optimizations = [tf.lite.Optimize.DEFAULT]
    tflite_model = converter.convert()
    OUT.write_bytes(tflite_model)
    print(f"Wrote {OUT} ({len(tflite_model) / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
