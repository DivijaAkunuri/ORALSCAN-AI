
from pathlib import Path
import csv

BASE_DIR = Path(__file__).resolve().parent

CSV_FILE = (
    BASE_DIR
    / "dataset"
    / "blur_testing"
    / "sharpness_scores.csv"
)

THRESHOLDS = [5, 8, 10, 12, 15, 18, 20, 25]

groups = {
    "original": [],
    "light_blur": [],
    "moderate_blur": [],
    "heavy_blur": [],
}

with open(CSV_FILE, "r", encoding="utf-8") as file:
    reader = csv.DictReader(file)

    for row in reader:
        group = row["image_group"]
        score = float(row["laplacian_variance"])

        if group in groups:
            groups[group].append(score)

print("\n========== THRESHOLD EVALUATION ==========")

for threshold in THRESHOLDS:
    print(f"\nThreshold: {threshold}")

    for group, scores in groups.items():
        if not scores:
            print(group, ": No images")
            continue

        rejected = sum(score < threshold for score in scores)
        accepted = len(scores) - rejected

        rejected_percent = rejected / len(scores) * 100
        accepted_percent = accepted / len(scores) * 100

        print(
            f"{group:15} | "
            f"Accepted: {accepted_percent:6.2f}% | "
            f"Rejected: {rejected_percent:6.2f}%"
        )

print("\nEvaluation completed.")
