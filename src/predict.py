
import os
import shutil
import urllib.request
from pathlib import Path

import joblib
import pandas as pd

from config import Config
from preprocess import wrangle_data, feature_engineer_data


BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "models" / "catBoost_model.joblib"


def ensure_model_available():
    """Download the trained model if it is not available locally."""

    if MODEL_PATH.exists():
        return

    model_url = os.getenv("CATBOOST_MODEL_URL")

    if not model_url:
        raise RuntimeError(
            "CatBoost model is missing. Set CATBOOST_MODEL_URL "
            "in your .env file to download it automatically."
        )

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = MODEL_PATH.with_suffix(".joblib.download")

    print("[INFO] CatBoost model not found. Downloading...")

    try:
        with urllib.request.urlopen(model_url, timeout=60) as response:
            with open(temporary_path, "wb") as output_file:
                shutil.copyfileobj(response, output_file)

        if temporary_path.stat().st_size == 0:
            raise RuntimeError("Downloaded model file is empty.")

        temporary_path.replace(MODEL_PATH)
        print("[INFO] CatBoost model downloaded successfully.")

    except Exception:
        temporary_path.unlink(missing_ok=True)
        raise


def predict_transactions(raw_df: pd.DataFrame) -> pd.DataFrame:
    """Preprocess transactions and predict fraud using CatBoost."""

    print("[INFO] Starting fraud prediction...")

    raw_df = raw_df.copy()

    if "is_fraud" not in raw_df.columns:
        raw_df["is_fraud"] = 0

    config = Config()
    clean_df = wrangle_data(raw_df, config)
    processed_df = feature_engineer_data(clean_df, config)

    X = processed_df.drop(columns=["is_fraud"])

    ensure_model_available()
    model = joblib.load(MODEL_PATH)

    predictions = model.predict(X).flatten().astype(int)
    probabilities = model.predict_proba(X)[:, 1]

    results = pd.DataFrame({
        "prediction": predictions,
        "fraud_probability": probabilities
    })

    results["risk_level"] = results["fraud_probability"].apply(
        lambda p: "High" if p >= 0.7
        else "Medium" if p >= 0.3
        else "Low"
    )

    print("[INFO] Fraud prediction complete.")

    return results
