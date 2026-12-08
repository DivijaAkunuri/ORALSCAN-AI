

from pathlib import Path
import cv2
import csv
import statistics

BASE_DIR = Path(__file__).resolve().parent

DATASET_DIRS = {
    "original": BASE_DIR / "dataset" / "image_gate" / "oral",
    "light_blur": BASE_DIR / "dataset" / "blur_testing" / "light_blur",
    "moderate_blur": BASE_DIR / "dataset" / "blur_testing" / "moderate_blur",
    "heavy_blur": BASE_DIR / "dataset" / "blur_testing" / "heavy_blur",
}

OUTPUT_CSV = BASE_DIR / "dataset" / "blur_testing" / "sharpness_scores.csv"

VALID_EXTENSIONS = {".jpg", ".jpeg", ".png"}


def percentile(values, percentage):
    values = sorted(values)

    if not values:
        return 0

    position = (len(values) - 1) * percentage / 100
    lower = int(position)
    upper = min(lower + 1, len(values) - 1)

    weight = position - lower

    return values[lower] * (1 - weight) + values[upper] * weight


def main():
    all_results = []
    group_scores = {}

    for group_name, folder in DATASET_DIRS.items():
        if not folder.exists():
            print("Folder not found:", folder)
            continue

        scores = []

        images = [
            path for path in folder.iterdir()
            if path.is_file()
            and path.suffix.lower() in VALID_EXTENSIONS
        ]

        for image_path in images:
            image = cv2.imread(str(image_path))

            if image is None:
                print("Could not read:", image_path.name)
                continue

            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

            sharpness = cv2.Laplacian(
                gray,
                cv2.CV_64F
            ).var()

            scores.append(sharpness)

            all_results.append([
                group_name,
                image_path.name,
                round(sharpness, 4)
            ])

        group_scores[group_name] = scores

    OUTPUT_CSV.parent.mkdir(parents=True, exist_ok=True)

    with open(OUTPUT_CSV, "w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)

        writer.writerow([
            "image_group",
            "image_name",
            "laplacian_variance"
        ])

        writer.writerows(all_results)

    print("\n========== SHARPNESS ANALYSIS ==========")

    for group_name, scores in group_scores.items():
        if not scores:
            print(f"\n{group_name}: No readable images")
            continue

        print(f"\nGroup: {group_name}")
        print("Images:", len(scores))
        print("Minimum:", round(min(scores), 2))
        print("25th percentile:", round(percentile(scores, 25), 2))
        print("Median:", round(statistics.median(scores), 2))
        print("75th percentile:", round(percentile(scores, 75), 2))
        print("Maximum:", round(max(scores), 2))
        print("Mean:", round(statistics.mean(scores), 2))

    print("\nCSV report saved to:")
    print(OUTPUT_CSV)


if __name__ == "__main__":
    main()
