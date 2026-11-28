# RiskPulse — AI-Powered Financial Fraud Detection

RiskPulse is a machine-learning-powered financial fraud detection platform designed to identify suspicious transactions, assess fraud risk, and provide explainable insights through an interactive dashboard.

The platform combines a Python machine learning pipeline, a FastAPI backend, a PostgreSQL database, and a modern React frontend to provide an end-to-end fraud analysis experience.

**GitHub Repository:** https://github.com/dhokhan-kamal7/RiskPulse-ML

---

## 1. Key Features

### Fraud Detection
- Machine-learning-based transaction fraud detection using CatBoost.
- Single and CSV batch transaction prediction.
- Fraud probability calculation.
- Risk classification into Low, Medium, and High categories.

### Interactive Dashboard
- Total transactions analyzed.
- Fraudulent transactions detected.
- Fraud detection rate.
- Transaction monitoring and analytics.

### Model Comparison
- Comparison of five machine learning algorithms.
- Accuracy, precision, recall, and F1-score evaluation.
- Model performance visualization.
- Confusion matrix analysis.

### Explainable AI
- SHAP feature importance visualization.
- SHAP summary (beeswarm) visualization.
- SHAP waterfall visualization.
- Analysis of features influencing fraud predictions.

### Transaction History
- Transaction records and fraud status.
- Search and filtering.
- Pagination.
- CSV export.

---

## 2. Technology Stack

| Component | Technologies |
|---|---|
| Programming Language | Python |
| Data Processing | Pandas, NumPy |
| Machine Learning | Scikit-learn, CatBoost, XGBoost, LightGBM |
| Explainable AI | SHAP |
| Backend | FastAPI |
| Frontend | React, Vite, JavaScript |
| Database | PostgreSQL |
| Data Visualization | Matplotlib, Seaborn |
| Version Control | Git, GitHub |

---

## 3. Dataset

This project uses the **Credit Card Fraud Detection / Fraud Detection dataset** from Kaggle:

https://www.kaggle.com/datasets/kartik2112/fraud-detection

The dataset contains financial transaction records with legitimate and fraudulent transactions.

The training dataset used in the project contains approximately:

- 1,296,675 transactions
- 7,506 fraudulent transactions
- 0.5789% fraud rate

**Important:** Dataset files are not included in this GitHub repository.

To prepare the training data:

1. Download the dataset from Kaggle.
2. Extract the files.
3. Place `fraudTrain.csv` inside:

```text
data/raw/fraudTrain.csv
```

The test dataset can also be retained locally for evaluation.

---

## 4. Project Structure

```text
RiskPulse-ML/
│
├── api/
│   └── main.py
│
├── dashboards/
│   └── app.py
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── Explainability.jsx
│   │   ├── FraudDetection.jsx
│   │   ├── ModelComparison.jsx
│   │   ├── TransactionHistory.jsx
│   │   ├── api.js
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── models/
│   └── encoders.joblib
│
├── notebooks/
│   ├── 01_data_exploration.ipynb
│   ├── 02_eda_and_cleaning.ipynb
│   ├── 03_feature_engineering.ipynb
│   ├── 04_model_training.ipynb
│   └── 05_model_explainability.ipynb
│
├── reports/
│   ├── figures/
│   └── model_metrics.json
│
├── sql/
│   ├── 01_create_schemas.sql
│   ├── 02_create_tables.sql
│   ├── 03_indexes_constraints.sql
│   └── 04_create_warehouse_staging_table.sql
│
├── src/
│   ├── config.py
│   ├── export_model_metrics.py
│   ├── ingest.py
│   ├── merge.py
│   ├── model_explainability.py
│   ├── model_training.py
│   ├── pipeline.py
│   ├── predict.py
│   ├── preprocess.py
│   ├── train_candidate.py
│   └── utils.py
│
├── .env.example
├── .gitignore
├── main.py
├── pyproject.toml
├── requirements.txt
└── README.md
```

---

## 5. Installation and Setup

### Prerequisites

Install the following before running the application:

- Python 3.11 or later
- Node.js and npm
- PostgreSQL
- Git

### Step 1: Clone the repository

```bash
git clone https://github.com/dhokhan-kamal7/RiskPulse-ML.git
cd RiskPulse-ML
```

### Step 2: Set up the Python environment

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install the Python dependencies:

```bash
pip install -r requirements.txt
```

### Step 3: Configure PostgreSQL

Create a PostgreSQL database named:

```text
riskpulse
```

Copy `.env.example` to `.env` and configure the database credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=riskpulse
DB_USER=postgres
DB_PASSWORD=your_password

CATBOOST_MODEL_URL=
```

Replace the example password with your own PostgreSQL password.

Do not commit your `.env` file to GitHub.

### Step 4: Prepare the trained model

The trained CatBoost model is not included in the Git repository because of its large file size.

The prediction system expects the model at:

```text
models/catBoost_model.joblib
```

Obtain the trained model separately and place it at that location.

Alternatively, configure `CATBOOST_MODEL_URL` in `.env` with a direct download URL for the model. The prediction code can download the model when it is missing locally.

The required encoder file is included in the repository:

```text
models/encoders.joblib
```

### Step 5: Prepare the dataset

Download the Kaggle dataset and place the training CSV at:

```text
data/raw/fraudTrain.csv
```

The dataset is kept locally and excluded from GitHub.

### Step 6: Start the FastAPI backend

From the project root, activate the virtual environment and run:

```bash
uvicorn api.main:app --reload
```

The backend will normally be available at:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### Step 7: Start the React frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite will display the frontend address in the terminal. By default:

```text
http://localhost:5173
```

Open that address in your browser to access RiskPulse.

---

## 6. Machine Learning Models

The project explores and compares five machine learning algorithms:

1. Logistic Regression
2. Random Forest
3. XGBoost
4. LightGBM
5. CatBoost

The models are evaluated using:

- Accuracy
- Precision
- Recall
- F1-score
- Confusion matrices

CatBoost is used as the primary model for fraud prediction in the application.

The evaluation results are available in:

```text
reports/model_metrics.json
```

---

## 7. Explainable AI

RiskPulse integrates SHAP (SHapley Additive exPlanations) to improve the interpretability of machine learning predictions.

The project includes:

- Feature importance analysis.
- SHAP beeswarm visualization.
- SHAP waterfall visualization.

These visualizations help explain which transaction characteristics influence model predictions.

---

## 8. Database and Data Pipeline

PostgreSQL is used to store and manage transaction data.

The ETL pipeline is organized into the following stages:

1. Extract raw transaction data from CSV files.
2. Load raw transactions into PostgreSQL.
3. Clean and preprocess transaction records.
4. Perform feature engineering.
5. Load processed records into staging tables.
6. Merge processed data into the warehouse.

The SQL scripts required for database schema and table setup are available in the `sql/` directory.

---

## 9. Important Notes and Limitations

- Dataset files are not included in the GitHub repository.
- The trained CatBoost model must be obtained separately.
- PostgreSQL must be configured before using database-backed functionality.
- Fraud detection performance depends on the quality and distribution of the input transaction data.
- SHAP waterfall visualizations included in the dashboard may represent an example transaction rather than a dynamically selected transaction.
- The project is intended as an academic and demonstration platform, not as a production financial decision system.

---

## 10. Future Improvements

Potential future enhancements include:

- MLflow experiment tracking.
- Docker-based deployment.
- Automated dataset and model provisioning.
- Real-time fraud monitoring.
- Model drift detection.
- Automated model retraining.
- Production-grade authentication and access control.

---

## Author

**RiskPulse-ML**

GitHub: https://github.com/dhokhan-kamal7

---

*RiskPulse — Making financial fraud detection smarter, more transparent, and more accessible.*
