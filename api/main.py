
import sys
from pathlib import Path
from io import BytesIO

import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL

BASE_DIR = Path(__file__).resolve().parent.parent
SRC_DIR = BASE_DIR / "src"
sys.path.insert(0, str(SRC_DIR))

from config import Config
from predict import predict_transactions

config = Config()

DATABASE_URL = URL.create(
    drivername="postgresql+psycopg2",
    username=config.DB_USER,
    password=config.DB_PASSWORD,
    host=config.DB_HOST,
    port=int(config.DB_PORT),
    database=config.DB_NAME,
)

engine = create_engine(DATABASE_URL, pool_pre_ping=True)

app = FastAPI(
    title="RiskPulse API",
    description="Fraud detection and transaction analysis API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def serialize_rows(rows):
    output = []
    for row in rows:
        item = dict(row)
        for key, value in item.items():
            if hasattr(value, "isoformat"):
                item[key] = value.isoformat()
        output.append(item)
    return output


@app.get("/")
def root():
    return {"message": "RiskPulse API is running"}


@app.get("/api/health")
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected",
            "model": "CatBoost",
            "project": "RiskPulse",
        }
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Database connection failed: {str(exc)}",
        )


@app.get("/api/dashboard/overview")
def dashboard_overview():
    try:
        with engine.connect() as connection:
            summary = connection.execute(text("""
                SELECT
                    COUNT(*) AS total_transactions,
                    COALESCE(SUM(is_fraud), 0) AS fraud_detected
                FROM raw.transactions_raw
            """)).mappings().one()

            trend = connection.execute(text("""
                SELECT
                    TO_CHAR(
                        DATE_TRUNC('month', trans_date_trans_time::timestamp),
                        'YYYY-MM'
                    ) AS month,
                    COUNT(*) AS transactions,
                    COALESCE(SUM(is_fraud), 0) AS fraud
                FROM raw.transactions_raw
                GROUP BY DATE_TRUNC('month', trans_date_trans_time::timestamp)
                ORDER BY DATE_TRUNC('month', trans_date_trans_time::timestamp)
            """)).mappings().all()

        total = int(summary["total_transactions"])
        fraud = int(summary["fraud_detected"])

        return {
            "total_transactions": total,
            "fraud_detected": fraud,
            "legitimate_transactions": total - fraud,
            "fraud_rate": round((fraud / total) * 100, 4) if total else 0,
            "monthly_trend": serialize_rows(trend),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Could not load dashboard data: {str(exc)}",
        )


@app.get("/api/transactions")
def transaction_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str = "",
    status: str = "All",
):
    try:
        offset = (page - 1) * page_size
        search_value = f"%{search.strip()}%"

        if status not in ["All", "Fraud", "Legitimate"]:
            raise HTTPException(
                status_code=400,
                detail="Invalid transaction status.",
            )

        fraud_filter = (
            None if status == "All"
            else 1 if status == "Fraud"
            else 0
        )

        params = {
            "search": search_value,
            "fraud_filter": fraud_filter,
            "limit": page_size,
            "offset": offset,
        }

        where_clause = """
            WHERE (
                CAST(:search AS TEXT) = '%%'
                OR trans_num ILIKE :search
                OR merchant ILIKE :search
                OR category ILIKE :search
            )
            AND (
                CAST(:fraud_filter AS INTEGER) IS NULL
                OR is_fraud = :fraud_filter
            )
        """

        with engine.connect() as connection:
            total = connection.execute(
                text(f"""
                    SELECT COUNT(*)
                    FROM raw.transactions_raw
                    {where_clause}
                """),
                params,
            ).scalar_one()

            rows = connection.execute(
                text(f"""
                    SELECT
                        trans_num,
                        merchant,
                        category,
                        amt,
                        trans_date_trans_time,
                        is_fraud
                    FROM raw.transactions_raw
                    {where_clause}
                    ORDER BY trans_date_trans_time DESC
                    LIMIT :limit OFFSET :offset
                """),
                params,
            ).mappings().all()

        return {
            "transactions": serialize_rows(rows),
            "total": int(total),
            "page": page,
            "page_size": page_size,
            "total_pages": (int(total) + page_size - 1) // page_size,
        }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Could not load transactions: {str(exc)}",
        )


@app.post("/api/predict/csv")
async def predict_csv(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV file.",
        )

    try:
        contents = await file.read()
        raw_df = pd.read_csv(BytesIO(contents))

        if raw_df.empty:
            raise HTTPException(
                status_code=400,
                detail="The uploaded CSV file is empty.",
            )

        results = predict_transactions(raw_df)

        # Return only non-sensitive transaction fields.
        safe_columns = [
            col for col in [
                "trans_num",
                "merchant",
                "category",
                "amt",
                "trans_date_trans_time",
            ]
            if col in raw_df.columns
        ]

        output = pd.concat(
            [
                raw_df[safe_columns].reset_index(drop=True),
                results.reset_index(drop=True),
            ],
            axis=1,
        )

        return {
            "total_transactions": len(output),
            "fraud_detected": int(output["prediction"].sum()),
            "results": output.to_dict(orient="records"),
        }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(exc)}",
        ) from exc

import sys
import json
from pathlib import Path
from io import BytesIO

import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL

BASE_DIR = Path(__file__).resolve().parent.parent
SRC_DIR = BASE_DIR / "src"
sys.path.insert(0, str(SRC_DIR))

from config import Config
from predict import predict_transactions

config = Config()

DATABASE_URL = URL.create(
    drivername="postgresql+psycopg2",
    username=config.DB_USER,
    password=config.DB_PASSWORD,
    host=config.DB_HOST,
    port=int(config.DB_PORT),
    database=config.DB_NAME,
)

engine = create_engine(DATABASE_URL, pool_pre_ping=True)

app = FastAPI(
    title="RiskPulse API",
    description="Fraud detection and transaction analysis API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def serialize_rows(rows):
    output = []
    for row in rows:
        item = dict(row)
        for key, value in item.items():
            if hasattr(value, "isoformat"):
                item[key] = value.isoformat()
        output.append(item)
    return output


@app.get("/")
def root():
    return {"message": "RiskPulse API is running"}


@app.get("/api/health")
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected",
            "model": "CatBoost",
            "project": "RiskPulse",
        }
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Database connection failed: {str(exc)}",
        )


@app.get("/api/dashboard/overview")
def dashboard_overview():
    try:
        with engine.connect() as connection:
            summary = connection.execute(text("""
                SELECT
                    COUNT(*) AS total_transactions,
                    COALESCE(SUM(is_fraud), 0) AS fraud_detected
                FROM raw.transactions_raw
            """)).mappings().one()

            trend = connection.execute(text("""
                SELECT
                    TO_CHAR(
                        DATE_TRUNC('month', trans_date_trans_time::timestamp),
                        'YYYY-MM'
                    ) AS month,
                    COUNT(*) AS transactions,
                    COALESCE(SUM(is_fraud), 0) AS fraud
                FROM raw.transactions_raw
                GROUP BY DATE_TRUNC('month', trans_date_trans_time::timestamp)
                ORDER BY DATE_TRUNC('month', trans_date_trans_time::timestamp)
            """)).mappings().all()

        total = int(summary["total_transactions"])
        fraud = int(summary["fraud_detected"])

        return {
            "total_transactions": total,
            "fraud_detected": fraud,
            "legitimate_transactions": total - fraud,
            "fraud_rate": round((fraud / total) * 100, 4) if total else 0,
            "monthly_trend": serialize_rows(trend),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Could not load dashboard data: {str(exc)}",
        )


@app.get("/api/transactions")
def transaction_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str = "",
    status: str = "All",
):
    try:
        offset = (page - 1) * page_size
        search_value = f"%{search.strip()}%"

        if status not in ["All", "Fraud", "Legitimate"]:
            raise HTTPException(
                status_code=400,
                detail="Invalid transaction status.",
            )

        fraud_filter = (
            None if status == "All"
            else 1 if status == "Fraud"
            else 0
        )

        params = {
            "search": search_value,
            "fraud_filter": fraud_filter,
            "limit": page_size,
            "offset": offset,
        }

        where_clause = """
            WHERE (
                CAST(:search AS TEXT) = '%%'
                OR trans_num ILIKE :search
                OR merchant ILIKE :search
                OR category ILIKE :search
            )
            AND (
                CAST(:fraud_filter AS INTEGER) IS NULL
                OR is_fraud = :fraud_filter
            )
        """

        with engine.connect() as connection:
            total = connection.execute(
                text(f"""
                    SELECT COUNT(*)
                    FROM raw.transactions_raw
                    {where_clause}
                """),
                params,
            ).scalar_one()

            rows = connection.execute(
                text(f"""
                    SELECT
                        trans_num,
                        merchant,
                        category,
                        amt,
                        trans_date_trans_time,
                        is_fraud
                    FROM raw.transactions_raw
                    {where_clause}
                    ORDER BY trans_date_trans_time DESC
                    LIMIT :limit OFFSET :offset
                """),
                params,
            ).mappings().all()

        return {
            "transactions": serialize_rows(rows),
            "total": int(total),
            "page": page,
            "page_size": page_size,
            "total_pages": (int(total) + page_size - 1) // page_size,
        }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Could not load transactions: {str(exc)}",
        )


@app.post("/api/predict/csv")
async def predict_csv(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV file.",
        )

    try:
        contents = await file.read()
        raw_df = pd.read_csv(BytesIO(contents))

        if raw_df.empty:
            raise HTTPException(
                status_code=400,
                detail="The uploaded CSV file is empty.",
            )

        results = predict_transactions(raw_df)

        safe_columns = [
            col for col in [
                "trans_num",
                "merchant",
                "category",
                "amt",
                "trans_date_trans_time",
            ]
            if col in raw_df.columns
        ]

        output = pd.concat(
            [
                raw_df[safe_columns].reset_index(drop=True),
                results.reset_index(drop=True),
            ],
            axis=1,
        )

        return {
            "total_transactions": len(output),
            "fraud_detected": int(output["prediction"].sum()),
            "results": output.to_dict(orient="records"),
        }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(exc)}",
        ) from exc


@app.get("/api/models/comparison")
def get_model_comparison():
    metrics_path = BASE_DIR / "reports" / "model_metrics.json"

    if not metrics_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Model evaluation metrics file not found.",
        )

    try:
        with open(metrics_path, "r", encoding="utf-8") as file:
            metrics = json.load(file)

        return metrics

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=500,
            detail="Model evaluation metrics file is invalid.",
        )
