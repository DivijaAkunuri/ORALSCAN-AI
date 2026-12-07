
import os
import copy
import random
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim

from PIL import Image
from collections import Counter
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix

from torchvision import models, transforms
from torch.utils.data import Dataset, DataLoader


# =====================================
# CONFIGURATION
# =====================================

DATASET_PATH = r"C:\Users\divij\OneDrive\Desktop\SMART-OM-EXTRACTED"

MODEL_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "lesion_classifier.pth"
)

BATCH_SIZE = 16
EPOCHS = 20
LEARNING_RATE = 0.0001
PATIENCE = 5
RANDOM_SEED = 42

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

print("Device:", DEVICE)


# =====================================
# REPRODUCIBILITY
# =====================================

random.seed(RANDOM_SEED)
np.random.seed(RANDOM_SEED)
torch.manual_seed(RANDOM_SEED)

if torch.cuda.is_available():
    torch.cuda.manual_seed_all(RANDOM_SEED)


# =====================================
# FOUR DATASET CATEGORIES
# =====================================

VALID_CLASSES = [
    "01. Normal",
    "02. Variation from normal",
    "03. OPMD",
    "04. Oral Cancer"
]

IMAGE_EXTENSIONS = (
    ".jpg", ".jpeg", ".png",
    ".bmp", ".tif", ".tiff", ".webp"
)


# =====================================
# IMAGE TRANSFORMATIONS
# =====================================

train_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(p=0.5),
    transforms.RandomRotation(10),
    transforms.ColorJitter(
        brightness=0.10,
        contrast=0.10,
        saturation=0.05
    ),
    transforms.ToTensor(),
    transforms.Normalize(
        [0.485, 0.456, 0.406],
        [0.229, 0.224, 0.225]
    )
])

val_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        [0.485, 0.456, 0.406],
        [0.229, 0.224, 0.225]
    )
])


# =====================================
# COLLECT IMAGES RECURSIVELY
# =====================================

all_paths = []
all_labels = []

print("\nScanning dataset...\n")

for label, class_name in enumerate(VALID_CLASSES):

    folder_path = os.path.join(
        DATASET_PATH,
        class_name
    )

    if not os.path.isdir(folder_path):
        raise FileNotFoundError(
            f"Dataset folder not found: {folder_path}"
        )

    image_paths = []

    for root, _, files in os.walk(folder_path):

        for filename in files:

            if filename.lower().endswith(IMAGE_EXTENSIONS):

                image_paths.append(
                    os.path.join(root, filename)
                )

    image_paths.sort()

    if len(image_paths) < 2:
        raise ValueError(
            f"Not enough images in {class_name}: {len(image_paths)}"
        )

    print(f"{class_name}: {len(image_paths)} images")

    all_paths.extend(image_paths)
    all_labels.extend([label] * len(image_paths))


print("\nTotal images:", len(all_paths))
print("Classes:", VALID_CLASSES)


# =====================================
# VERIFY CLASS DISTRIBUTION
# =====================================

original_counts = Counter(all_labels)

print("\nOriginal class distribution:")

for index, class_name in enumerate(VALID_CLASSES):
    print(
        f"{class_name}: {original_counts[index]}"
    )


# =====================================
# STRATIFIED TRAIN / VALIDATION SPLIT
# =====================================

indices = np.arange(len(all_paths))

train_indices, val_indices = train_test_split(
    indices,
    test_size=0.20,
    random_state=RANDOM_SEED,
    stratify=all_labels
)

print("\nTraining images:", len(train_indices))
print("Validation images:", len(val_indices))


# =====================================
# CUSTOM DATASET
# =====================================

class OralLesionDataset(Dataset):

    def __init__(self, image_paths, labels, transform=None):

        self.image_paths = image_paths
        self.labels = labels
        self.transform = transform

    def __len__(self):
        return len(self.image_paths)

    def __getitem__(self, index):

        image_path = self.image_paths[index]
        label = self.labels[index]

        try:
            with Image.open(image_path) as img:
                image = img.convert("RGB")

        except Exception as error:
            raise RuntimeError(
                f"Could not read image: {image_path}"
            ) from error

        if self.transform:
            image = self.transform(image)

        return image, label


train_paths = [all_paths[i] for i in train_indices]
train_labels = [all_labels[i] for i in train_indices]

val_paths = [all_paths[i] for i in val_indices]
val_labels = [all_labels[i] for i in val_indices]


train_dataset = OralLesionDataset(
    train_paths,
    train_labels,
    train_transform
)

val_dataset = OralLesionDataset(
    val_paths,
    val_labels,
    val_transform
)


# =====================================
# TRAINING CLASS DISTRIBUTION
# =====================================

train_counts = Counter(train_labels)

print("\nTraining class distribution:")

for index, class_name in enumerate(VALID_CLASSES):
    print(f"{class_name}: {train_counts[index]}")


# =====================================
# CLASS WEIGHTS
# =====================================

total_train = len(train_labels)

class_weights = []

for index in range(len(VALID_CLASSES)):

    count = train_counts[index]

    if count == 0:
        raise ValueError(
            f"No training images for {VALID_CLASSES[index]}"
        )

    weight = total_train / (
        len(VALID_CLASSES) * count
    )

    class_weights.append(weight)


weights = torch.tensor(
    class_weights,
    dtype=torch.float32
).to(DEVICE)

print("\nClass weights:", weights)


# =====================================
# DATA LOADERS
# =====================================

train_loader = DataLoader(
    train_dataset,
    batch_size=BATCH_SIZE,
    shuffle=True,
    num_workers=0
)

val_loader = DataLoader(
    val_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=0
)


# =====================================
# MOBILENETV2 MODEL
# =====================================

print("\nLoading MobileNetV2...")

model = models.mobilenet_v2(
    weights=models.MobileNet_V2_Weights.DEFAULT
)

# Freeze all feature layers initially.
for parameter in model.features.parameters():
    parameter.requires_grad = False

# Replace final classification layer.
model.classifier[1] = nn.Linear(
    model.last_channel,
    len(VALID_CLASSES)
)

# Fine-tune the final feature blocks.
for parameter in model.features[-3:].parameters():
    parameter.requires_grad = True

model = model.to(DEVICE)


# =====================================
# LOSS AND OPTIMIZER
# =====================================

criterion = nn.CrossEntropyLoss(
    weight=weights
)

optimizer = optim.Adam(
    [
        {
            "params": model.features[-3:].parameters(),
            "lr": LEARNING_RATE * 0.1
        },
        {
            "params": model.classifier.parameters(),
            "lr": LEARNING_RATE
        }
    ]
)

scheduler = optim.lr_scheduler.ReduceLROnPlateau(
    optimizer,
    mode="min",
    factor=0.5,
    patience=2
)


# =====================================
# TRAINING AND VALIDATION
# =====================================

best_val_loss = float("inf")
best_model_weights = copy.deepcopy(model.state_dict())

epochs_without_improvement = 0

for epoch in range(EPOCHS):

    # -----------------------------
    # TRAINING
    # -----------------------------

    model.train()

    running_loss = 0.0
    train_correct = 0
    train_total = 0

    for images, labels in train_loader:

        images = images.to(DEVICE)
        labels = labels.to(DEVICE)

        optimizer.zero_grad()

        outputs = model(images)

        loss = criterion(outputs, labels)

        loss.backward()
        optimizer.step()

        running_loss += loss.item()

        predictions = torch.argmax(outputs, dim=1)

        train_total += labels.size(0)

        train_correct += (
            predictions == labels
        ).sum().item()

    train_loss = running_loss / len(train_loader)

    train_accuracy = (
        100 * train_correct / train_total
    )


    # -----------------------------
    # VALIDATION
    # -----------------------------

    model.eval()

    val_loss_total = 0.0
    val_correct = 0
    val_total = 0

    all_predictions = []
    all_true_labels = []

    with torch.no_grad():

        for images, labels in val_loader:

            images = images.to(DEVICE)
            labels = labels.to(DEVICE)

            outputs = model(images)

            loss = criterion(outputs, labels)

            val_loss_total += loss.item()

            predictions = torch.argmax(outputs, dim=1)

            val_total += labels.size(0)

            val_correct += (
                predictions == labels
            ).sum().item()

            all_predictions.extend(
                predictions.cpu().numpy()
            )

            all_true_labels.extend(
                labels.cpu().numpy()
            )

    val_loss = val_loss_total / len(val_loader)

    val_accuracy = (
        100 * val_correct / val_total
    )

    scheduler.step(val_loss)


    # -----------------------------
    # DISPLAY RESULTS
    # -----------------------------

    print("\n" + "=" * 55)

    print(
        f"Epoch [{epoch + 1}/{EPOCHS}]"
    )

    print(f"Training Loss: {train_loss:.4f}")

    print(f"Training Accuracy: {train_accuracy:.2f}%")

    print(f"Validation Loss: {val_loss:.4f}")

    print(f"Validation Accuracy: {val_accuracy:.2f}%")

    print("=" * 55)


    # -----------------------------
    # SAVE BEST MODEL
    # -----------------------------

    if val_loss < best_val_loss:

        best_val_loss = val_loss

        best_model_weights = copy.deepcopy(
            model.state_dict()
        )

        epochs_without_improvement = 0

        print("Best model updated!")

    else:

        epochs_without_improvement += 1

        print(
            "No improvement:",
            epochs_without_improvement,
            "/",
            PATIENCE
        )


    # -----------------------------
    # EARLY STOPPING
    # -----------------------------

    if epochs_without_improvement >= PATIENCE:

        print("\nEarly stopping triggered.")

        break


# =====================================
# RESTORE BEST MODEL
# =====================================

model.load_state_dict(best_model_weights)

model.eval()


# =====================================
# FINAL VALIDATION REPORT
# =====================================

final_predictions = []
final_labels = []

with torch.no_grad():

    for images, labels in val_loader:

        images = images.to(DEVICE)

        outputs = model(images)

        predictions = torch.argmax(
            outputs,
            dim=1
        )

        final_predictions.extend(
            predictions.cpu().numpy()
        )

        final_labels.extend(
            labels.numpy()
        )


print("\nFINAL CLASSIFICATION REPORT\n")

print(
    classification_report(
        final_labels,
        final_predictions,
        labels=list(range(len(VALID_CLASSES))),
        target_names=VALID_CLASSES,
        zero_division=0
    )
)


print("\nCONFUSION MATRIX\n")

print(
    confusion_matrix(
        final_labels,
        final_predictions,
        labels=list(range(len(VALID_CLASSES)))
    )
)


# =====================================
# SAVE BEST MODEL
# =====================================

torch.save(
    {
        "model_state_dict": model.state_dict(),
        "classes": VALID_CLASSES,
        "model_name": "MobileNetV2",
        "image_size": 224
    },
    MODEL_PATH
)

print("\n=====================================")
print("BEST LESION CLASSIFICATION MODEL SAVED!")
print("Saved at:", MODEL_PATH)
print("Classes:", VALID_CLASSES)
print("=====================================")
