
import torch
import torch.nn as nn

from torchvision import models, transforms
from PIL import Image
from pathlib import Path

# Paths
MODEL_PATH = Path(__file__).resolve().parent / "image_gate_new.pth"

# Device
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# Load saved model
checkpoint = torch.load(
    MODEL_PATH,
    map_location=device,
    weights_only=False
)

classes = checkpoint["classes"]

model = models.mobilenet_v2(weights=None)
model.classifier[1] = nn.Linear(model.last_channel, len(classes))
model.load_state_dict(checkpoint["model_state_dict"])

model = model.to(device)
model.eval()

# Same preprocessing used during training, without augmentation
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

# Image prediction
def predict_image(image_path):
    image = Image.open(image_path).convert("RGB")
    image = transform(image).unsqueeze(0).to(device)

    with torch.no_grad():
        outputs = model(image)
        probabilities = torch.softmax(outputs, dim=1)
        confidence, predicted = torch.max(probabilities, 1)

    label = classes[predicted.item()]

    print("Image:", image_path)
    print("Prediction:", label.upper())
    print("Confidence:", f"{confidence.item() * 100:.2f}%")
    print("-" * 40)


if __name__ == "__main__":
    image_path = input("Enter image path: ").strip().strip('"')

    if Path(image_path).is_file():
        predict_image(image_path)
    else:
        print("Image file not found!")
