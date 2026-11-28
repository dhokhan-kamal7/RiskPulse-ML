import pandas as pd 
import joblib
from datetime import date 
from sklearn.preprocessing import LabelEncoder
from config import Config
from pathlib import Path
from ingest import get_db_connection_engine

def calculate_age(birth_date: date) -> int:
    """Calculates age in years from a given birth date."""
    today_date = date.today()
    age  = int((today_date - birth_date).days / 365)
    return age

def wrangle_data(df: pd.DataFrame, config: Config) -> pd.DataFrame:
    """Wrangle raw transaction data for analysis."""
    print("[INFO] Starting data wrangling...")

    df = df.copy()

    # Convert date columns
    df["trans_date_trans_time"] = pd.to_datetime(
        df["trans_date_trans_time"],
        format="%Y-%m-%d %H:%M:%S"
    )
    df["dob"] = pd.to_datetime(df["dob"])

    # Extract time features and calculate age
    df = df.assign(
        trans_month=df["trans_date_trans_time"].dt.month,
        trans_day=df["trans_date_trans_time"].dt.day,
        trans_hour=df["trans_date_trans_time"].dt.hour,
        age=[calculate_age(d.date()) for d in df["dob"]]
    )

    # Drop unnecessary columns
    df.drop(["trans_date_trans_time", "dob"], axis=1, inplace=True)
    df.drop(config.DROP_COLS, axis=1, inplace=True)

    # Preserve the exact training feature order
    df = df[
        [
            "category", "amt", "gender", "street", "city", "state",
            "zip", "lat", "long", "city_pop", "job", "merch_lat",
            "merch_long", "trans_month", "trans_day", "trans_hour",
            "age", "is_fraud"
        ]
    ]

    print("[INFO] Data wrangling complete.")
    return df

def feature_engineer_data(df: pd.DataFrame, config: Config) -> pd.DataFrame:
    """Feature engineer using saved training encoders."""
    print("[INFO] Starting feature engineering...")

    engineered_df = df.copy()
    base_dir = Path(__file__).resolve().parent.parent
    encoder_path = base_dir / "models" / "encoders.joblib"
    encoders = joblib.load(encoder_path)
    
    for col in config.ENCODE_COLS:
        values = engineered_df[col].astype(str)
        classes = encoders[col].classes_

        mapping = {label: index for index, label in enumerate(classes)}

        engineered_df[col] = (
            values.map(mapping)
            .fillna(-1)
            .astype(int)
        )

    print("[INFO] Feature engineering complete.")
    return engineered_df

# If run directly (for testing/debugging preprocessing specifically)
if __name__ == "__main__":
    conf = Config()
    engine = get_db_connection_engine(conf)
    
    # Read raw data from DB
    print(f"[INFO] Fetching raw data from {conf.RAW_TABLE}...")
    df_raw = pd.read_sql_table(
        conf.RAW_TABLE.split('.')[1], 
        schema=conf.RAW_TABLE.split('.')[0], 
        con=engine
        )
    
    # Process
    df_clean = wrangle_data(df_raw, conf)
    df_processed = feature_engineer_data(df_clean, conf)

    # Write to STAGING table first
    print(f"[INFO] Writing processed data to temporary staging table {conf.STAGING_TABLE}...")
    df_processed.to_sql(
        name=conf.STAGING_TABLE.split('.')[1],
        schema=conf.STAGING_TABLE.split('.')[0],
        con=engine,
        if_exists='replace', # Replace the staging table every run
        index=False
    )
    print(f"[INFO] Total rows written to staging: {len(df_processed)}")