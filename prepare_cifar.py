
import tarfile
import pickle
import random
from pathlib import Path
from PIL import Image

# Project folders
PROJECT_DIR = Path(__file__).resolve().parent
ZIP_PATH = Path.home() / "Downloads" / "cifar-10-python.tar.gz"
OUTPUT_DIR = PROJECT_DIR / "dataset" / "image_gate" / "cifar_staging"

# CIFAR-10 categories
CLASSES = [
    "airplane", "automobile", "bird", "cat", "deer",
    "dog", "frog", "horse", "ship", "truck"
]

random.seed(42)

if not ZIP_PATH.exists():
    raise FileNotFoundError(f"Dataset not found: {ZIP_PATH}")

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

selected = {name: [] for name in CLASSES}

with tarfile.open(ZIP_PATH, "r:gz") as archive:
    for member in archive.getmembers():
        if not member.isfile() or "/data_batch_" not in member.name:
            continue

        file = archive.extractfile(member)
        if file is None:
            continue

        batch = pickle.load(file, encoding="bytes")
        images = batch[b"data"]
        labels = batch[b"labels"]

        for image_data, label in zip(images, labels):
            class_name = CLASSES[label]

            if len(selected[class_name]) < 50:
                selected[class_name].append(image_data)

        if all(len(images) == 50 for images in selected.values()):
            break

# Save 50 images per category
for class_name, images in selected.items():
    if len(images) != 50:
        raise RuntimeError(
            f"{class_name}: expected 50, found {len(images)}"
        )

    for index, image_data in enumerate(images, start=1):
        image = Image.fromarray(
            image_data.reshape(3, 32, 32).transpose(1, 2, 0)
        )

        image = image.resize((224, 224), Image.Resampling.LANCZOS)

        image.save(
            OUTPUT_DIR / f"{class_name}_{index:03d}.jpg",
            quality=95
        )

    print(f"{class_name}: {len(images)} images saved")

print("\nSUCCESS: 500 images prepared.")
print(f"Location: {OUTPUT_DIR}")
