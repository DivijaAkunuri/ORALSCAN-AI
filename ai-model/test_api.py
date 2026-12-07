import requests
from pathlib import Path

url = "http://127.0.0.1:5001/predict"

image_path = input("Enter full image path: ").strip().strip('"')

if not Path(image_path).is_file():
    print("Image not found!")
else:
    with open(image_path, "rb") as image:
        response = requests.post(
            url,
            files={"image": (Path(image_path).name, image, "image/jpeg")}
        )

    print("HTTP Status:", response.status_code)
    print("API Response:", response.json())