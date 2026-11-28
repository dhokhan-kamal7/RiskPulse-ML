
from pathlib import Path
import joblib
import pandas as pd

from catboost import CatBoostClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
)

from config import Config


# --------------------------------------------------
# 1. Paths and configuration
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "raw" / "fraudTrain.csv"
MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "catboost_candidate.joblib"
ENCODER_PATH = MODEL_DIR / "catboost_candidate_encoders.joblib"

config = Config()

FEATURE_COLUMNS = [
    "category", "amt", "gender", "street", "city", "state",
    "zip", "lat", "long", "city_pop", "job", "merch_lat",
    "merch_long", "trans_month", "trans_day", "trans_hour",
    "age",
]

CAT_FEATURES = [
    "category", "gender", "street", "city", "state",
    "job", "trans_month", "trans_day", "trans_hour",
]


# --------------------------------------------------
# 2. Load and preprocess raw data
# --------------------------------------------------

print("[INFO] Loading training dataset...")

df = pd.read_csv(DATA_PATH)

df["trans_date_trans_time"] = pd.to_datetime(
    df["trans_date_trans_time"]
)
df["dob"] = pd.to_datetime(df["dob"])

# Calculate age at the time of each transaction
transaction_dates = df["trans_date_trans_time"]
birth_dates = df["dob"]

df["age"] = (
    transaction_dates.dt.year
    - birth_dates.dt.year
    - (
        (transaction_dates.dt.month < birth_dates.dt.month)
        | (
            (transaction_dates.dt.month == birth_dates.dt.month)
            & (transaction_dates.dt.day < birth_dates.dt.day)
        )
    ).astype(int)
)

df["trans_month"] = transaction_dates.dt.month
df["trans_day"] = transaction_dates.dt.day
df["trans_hour"] = transaction_dates.dt.hour

df.drop(
    ["trans_date_trans_time", "dob"] + config.DROP_COLS,
    axis=1,
    inplace=True,
)

df = df[FEATURE_COLUMNS + ["is_fraud"]]

print("[INFO] Preprocessing complete.")
print("Dataset shape:", df.shape)


# --------------------------------------------------
# 3. Chronological training/validation split
# --------------------------------------------------

print("[INFO] Creating chronological split...")

raw_dates = pd.to_datetime(
    pd.read_csv(
        DATA_PATH,
        usecols=["trans_date_trans_time"]
    )["trans_date_trans_time"]
)

split_date = pd.Timestamp("2020-04-01")

train_mask = raw_dates < split_date

X_train = df.loc[train_mask].drop(columns=["is_fraud"]).copy()
y_train = df.loc[train_mask, "is_fraud"].astype(int)

X_val = df.loc[~train_mask].drop(columns=["is_fraud"]).copy()
y_val = df.loc[~train_mask, "is_fraud"].astype(int)

print("Training transactions:", len(X_train))
print("Training fraud cases:", int(y_train.sum()))
print("Validation transactions:", len(X_val))
print("Validation fraud cases:", int(y_val.sum()))


# --------------------------------------------------
# 4. Fit encoders on training data only
# --------------------------------------------------

print("[INFO] Fitting training-only encoders...")

encoders = {}

for col in config.ENCODE_COLS:
    encoder = LabelEncoder()

    X_train[col] = X_train[col].astype(str)
    X_val[col] = X_val[col].astype(str)

    X_train[col] = encoder.fit_transform(X_train[col])

    mapping = {
        label: index
        for index, label in enumerate(encoder.classes_)
    }

    X_val[col] = (
        X_val[col]
        .map(mapping)
        .fillna(-1)
        .astype(int)
    )

    encoders[col] = encoder

joblib.dump(encoders, ENCODER_PATH)

print("[INFO] Candidate encoders saved.")


# --------------------------------------------------
# 5. Train candidate CatBoost model
# --------------------------------------------------

print("[INFO] Training candidate CatBoost model...")

model = CatBoostClassifier(
    iterations=1000,
    random_seed=42,
    learning_rate=0.5,
    loss_function="Logloss",
    eval_metric="AUC",
    verbose=100,
    allow_writing_files=False,
)

model.fit(
    X_train,
    y_train,
    cat_features=CAT_FEATURES,
    eval_set=(X_val, y_val),
    early_stopping_rounds=100,
    use_best_model=True,
)

joblib.dump(model, MODEL_PATH)

print("[INFO] Candidate model saved.")


# --------------------------------------------------
# 6. Evaluate on validation data
# --------------------------------------------------

print("\n========== VALIDATION RESULTS ==========")

probabilities = model.predict_proba(X_val)[:, 1]

for threshold in [0.50, 0.40, 0.30, 0.20]:
    predictions = (probabilities >= threshold).astype(int)

    print(f"\nThreshold: {threshold:.2f}")
    print(f"Accuracy:  {accuracy_score(y_val, predictions):.4f}")
    print(f"Precision: {precision_score(y_val, predictions, zero_division=0):.4f}")
    print(f"Recall:    {recall_score(y_val, predictions, zero_division=0):.4f}")
    print(f"F1 Score:  {f1_score(y_val, predictions, zero_division=0):.4f}")

    print("Confusion matrix:")
    print(confusion_matrix(y_val, predictions))

print("\nROC-AUC:", round(roc_auc_score(y_val, probabilities), 4))
print("PR-AUC:", round(average_precision_score(y_val, probabilities), 4))

print("\n[INFO] Candidate training and validation complete.")
