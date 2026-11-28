
import json
import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
NOTEBOOK_PATH = BASE_DIR / "notebooks" / "04_model_training.ipynb"
OUTPUT_PATH = BASE_DIR / "reports" / "model_metrics.json"

with open(NOTEBOOK_PATH, encoding="utf-8") as file:
    notebook = json.load(file)

models = []

for cell in notebook["cells"]:
    if cell.get("cell_type") != "code":
        continue

    for output in cell.get("outputs", []):
        raw_text = output.get("text", [])

        if isinstance(raw_text, list):
            output_text = "".join(raw_text)
        else:
            output_text = str(raw_text)

        name_match = re.search(
            r"(?m)^\s*(Logistic Regression|Random Forest Classifier|"
            r"XGBoost Classifier|LightBM Classifier|CatBoost Classifier)\s*$",
            output_text,
        )

        if not name_match:
            continue

        name = name_match.group(1).replace(" Classifier", "")
        if name == "LightBM":
            name = "LightGBM"

        metrics = {}

        patterns = {
            "accuracy": r"Accuracy score:\s*([0-9.]+)",
            "precision": r"Precision score:\s*([0-9.]+)",
            "recall": r"Recall score:\s*([0-9.]+)",
            "f1": r"F1-score:\s*([0-9.]+)",
        }

        for key, pattern in patterns.items():
            match = re.search(pattern, output_text, re.IGNORECASE)
            if match:
                metrics[key] = round(float(match.group(1)) * 100, 2)

        if len(metrics) == 4:
            models.append({"name": name, **metrics})

# Remove duplicate model entries, if any
unique_models = {model["name"]: model for model in models}

result = {
    "source": "Original training notebook evaluation",
    "models": list(unique_models.values()),
}

if len(result["models"]) != 5:
    raise ValueError(
        f"Expected 5 model evaluations, found {len(result['models'])}. "
        "Check the notebook outputs."
    )

OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

with open(OUTPUT_PATH, "w", encoding="utf-8") as file:
    json.dump(result, file, indent=4)

print(f"Successfully extracted {len(result['models'])} models.")

for model in result["models"]:
    print(f"{model['name']}: F1 = {model['f1']}%")

print(f"Saved to: {OUTPUT_PATH}")
