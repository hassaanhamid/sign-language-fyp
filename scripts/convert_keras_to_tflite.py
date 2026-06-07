#!/usr/bin/env python3
r"""
NOT for this mobile app — sign_language_model_top10.keras uses (30, 258) + LSTM.

Use instead:
  python scripts\export_landmarks_tflite.py
"""
from pathlib import Path

HOME = Path(r"C:\Users\Hassaan Okarci")
KERAS_PATH = HOME / "sign_language_model_top10.keras"
OUT = HOME / "landmarks.tflite"


def main() -> None:
    import tensorflow as tf

    if not KERAS_PATH.exists():
        raise SystemExit(f"Missing {KERAS_PATH}")

    print(f"Loading {KERAS_PATH} ...")
    model = tf.keras.models.load_model(str(KERAS_PATH))
    model.summary()

    inp = model.input_shape
    print("Input shape:", inp)
    if inp and len(inp) >= 3 and (inp[1], inp[2]) != (30, 63):
        print("WARNING: model input is not (30, 63). App expects 30x63 landmarks.")

    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.target_spec.supported_ops = [tf.lite.OpsSet.TFLITE_BUILTINS]
    tflite_model = converter.convert()
    OUT.write_bytes(tflite_model)
    kb = len(tflite_model) / 1024
    print(f"Wrote {OUT} ({kb:.1f} KB)")
    if len(tflite_model) < 50_000:
        print("WARNING: file still small — model may be invalid for the app.")


if __name__ == "__main__":
    main()
