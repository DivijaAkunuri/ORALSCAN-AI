
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
from pathlib import Path

MODEL_PATH = Path(__file__).parent / "image_gate_candidate.pth"

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

classes = ["invalid", "oral"]

model = models.mobilenet_v2(weights=None)
model.classifier[1] = nn.Linear(model.last_channel, 2)

checkpoint = torch.load(
    MODEL_PATH,
    map_location=device,
    weights_only=True
)

model.load_state_dict(checkpoint["model_state_dict"])
classes = checkpoint.get("classes", classes)

model = model.to(device)
model.eval()

transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        [0.485, 0.456, 0.406],
        [0.229, 0.224, 0.225]
    )
])

print("Candidate image gate loaded.")
print("Classes:", classes)

while True:
    image_path = input("\nEnter image path (or type exit): ").strip().strip('"')

    if image_path.lower() == "exit":
        break

    try:
        image = Image.open(image_path).convert("RGB")
        tensor = transform(image).unsqueeze(0).to(device)

        with torch.no_grad():
            probabilities = torch.softmax(model(tensor), dim=1)[0]

        index = probabilities.argmax().item()

        print("Prediction:", classes[index].upper())
        print("Confidence:", f"{probabilities[index].item() * 100:.2f}%")

    except Exception as error:
        print("Error:", error)
