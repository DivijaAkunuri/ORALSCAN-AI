
from pathlib import Path
import cv2

# Project folders
BASE_DIR = Path(__file__).resolve().parent
SOURCE_DIR = BASE_DIR / "dataset" / "image_gate" / "oral"
OUTPUT_DIR = BASE_DIR / "dataset" / "blur_testing"

# Gaussian blur kernel sizes (must be odd numbers)
BLUR_LEVELS = {
    "light_blur": 3,
    "moderate_blur": 7,
    "heavy_blur": 15,
}

VALID_EXTENSIONS = {".jpg", ".jpeg", ".png"}


def main():
    if not SOURCE_DIR.exists():
        print("ERROR: Oral image folder not found:")
        print(SOURCE_DIR)
        return

    images = [
        path for path in SOURCE_DIR.iterdir()
        if path.is_file() and path.suffix.lower() in VALID_EXTENSIONS
    ]

    print("Original images found:", len(images))

    if not images:
        print("No images found. Nothing was changed.")
        return

    for level_name in BLUR_LEVELS:
        (OUTPUT_DIR / level_name).mkdir(parents=True, exist_ok=True)

    successful = 0

    for index, image_path in enumerate(images, start=1):
        image = cv2.imread(str(image_path))

        if image is None:
            print("Could not read:", image_path.name)
            continue

        for level_name, kernel_size in BLUR_LEVELS.items():
            blurred = cv2.GaussianBlur(
                image,
                (kernel_size, kernel_size),
                0
            )

            output_path = (
                OUTPUT_DIR
                / level_name
                / f"{image_path.stem}_{level_name}.jpg"
            )

            saved = cv2.imwrite(str(output_path), blurred)

            if not saved:
                print("Could not save:", output_path)
                continue

        successful += 1

        if index % 50 == 0:
            print(f"Processed {index}/{len(images)} images")

    print("\nBlur dataset preparation completed.")
    print("Successfully processed:", successful)
    print("Output folder:", OUTPUT_DIR)
    print("Original images were not modified.")


if __name__ == "__main__":
    main()
