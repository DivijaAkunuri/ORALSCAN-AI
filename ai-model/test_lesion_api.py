
import requests
import os

dataset_path = r"C:\Users\divij\OneDrive\Desktop\SMART-OM-EXTRACTED\04. Oral Cancer"

image_path = None

# Search inside all nested folders
for root, dirs, files in os.walk(dataset_path):
    for filename in files:
        if filename.lower().endswith(
            (".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff")
        ):
            image_path = os.path.join(root, filename)
            break

    if image_path:
        break

if not image_path:
    print("No images found!")
    exit()

print("Testing Oral Cancer image:", image_path)

with open(image_path, "rb") as image:
    response = requests.post(
        "http://127.0.0.1:5001/predict-lesion",
        files={"image": image}
    )

print("\nHTTP Status:", response.status_code)
print("Prediction Result:")

try:
    print(response.json())
except Exception:
    print(response.text)
