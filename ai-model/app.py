
import os
import torch
import torch.nn as nn
import cv2
import numpy as np

from flask import Flask, request, jsonify
from flask_cors import CORS
from torchvision import models, transforms
from PIL import Image


# ==========================================
# APPLICATION CONFIGURATION
# ==========================================

app = Flask(__name__)
CORS(app)

DEVICE = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "model")

print("Loading ORALSCAN-AI models...")
print("Device:", DEVICE)


# ==========================================
# IMAGE QUALITY CONFIGURATION
# ==========================================

# Provisional threshold based on controlled blur experiments.
# Images below this score are rejected as blurry.
BLUR_THRESHOLD = 10.0

print("Blur detection enabled.")
print("Blur threshold:", BLUR_THRESHOLD)


# ==========================================
# IMAGE TRANSFORMATION
# ==========================================

image_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        [0.485, 0.456, 0.406],
        [0.229, 0.224, 0.225]
    )
])


# ==========================================
# MODEL 1: IMAGE GATE
# ORAL vs INVALID
# ==========================================

GATE_MODEL_PATH = os.path.join(
    MODEL_DIR,
    "image_gate_new.pth"
)

GATE_CLASSES = ["invalid", "oral"]

gate_model = models.mobilenet_v2(weights=None)

gate_model.classifier[1] = nn.Linear(
    gate_model.last_channel,
    len(GATE_CLASSES)
)

gate_checkpoint = torch.load(
    GATE_MODEL_PATH,
    map_location=DEVICE,
    weights_only=True
)

if "model_state_dict" in gate_checkpoint:
    gate_model.load_state_dict(
        gate_checkpoint["model_state_dict"]
    )

    GATE_CLASSES = gate_checkpoint.get(
        "classes",
        ["invalid", "oral"]
    )
else:
    gate_model.load_state_dict(gate_checkpoint)

gate_model = gate_model.to(DEVICE)
gate_model.eval()

print("Image Gate loaded successfully!")
print("Gate classes:", GATE_CLASSES)


# ==========================================
# MODEL 2: FOUR-CLASS LESION CLASSIFIER
# ==========================================

LESION_MODEL_PATH = os.path.join(
    MODEL_DIR,
    "lesion_classifier.pth"
)

lesion_checkpoint = torch.load(
    LESION_MODEL_PATH,
    map_location=DEVICE,
    weights_only=True
)

LESION_CLASSES = lesion_checkpoint["classes"]

lesion_model = models.mobilenet_v2(weights=None)

lesion_model.classifier[1] = nn.Linear(
    lesion_model.last_channel,
    len(LESION_CLASSES)
)

lesion_model.load_state_dict(
    lesion_checkpoint["model_state_dict"]
)

lesion_model = lesion_model.to(DEVICE)
lesion_model.eval()

print("Lesion Classifier loaded successfully!")
print("Lesion classes:", LESION_CLASSES)


# ==========================================
# THREE FINAL DISPLAY CATEGORIES
# ==========================================

CLASS_GROUPS = {
    "Normal": [
        "01. Normal",
        "02. Variation from normal"
    ],

    "Pre-cancerous": [
        "03. OPMD"
    ],

    "Cancerous": [
        "04. Oral Cancer"
    ]
}


# ==========================================
# HELPER: LOAD IMAGE
# ==========================================

def prepare_image(file):

    file.stream.seek(0)

    image = Image.open(file.stream).convert("RGB")

    tensor = image_transform(image).unsqueeze(0)

    file.stream.seek(0)

    return tensor.to(DEVICE)


# ==========================================
# HELPER: CALCULATE IMAGE SHARPNESS
# VARIANCE OF THE LAPLACIAN
# ==========================================

def calculate_sharpness(file):

    file.stream.seek(0)

    image = Image.open(file.stream).convert("RGB")

    image_array = np.array(image)

    gray_image = cv2.cvtColor(
        image_array,
        cv2.COLOR_RGB2GRAY
    )

    laplacian = cv2.Laplacian(
        gray_image,
        cv2.CV_64F
    )

    sharpness_score = laplacian.var()

    file.stream.seek(0)

    return float(sharpness_score)


# ==========================================
# API 1: IMAGE GATE + BLUR DETECTION
# ==========================================


@app.route("/predict", methods=["POST"])
def predict():

    if "image" not in request.files:
        return jsonify({
            "success": False,
            "message": "No image uploaded"
        }), 400

    try:
        uploaded_file = request.files["image"]

        # ----------------------------------
        # CHECK 1: BLUR DETECTION FIRST
        # ----------------------------------

        sharpness_score = calculate_sharpness(uploaded_file)

        print("Image sharpness score:", round(sharpness_score, 2))
        print("Blur threshold:", BLUR_THRESHOLD)

        if sharpness_score < BLUR_THRESHOLD:

            print("Image rejected: insufficient sharpness.")

            return jsonify({
                "status": "rejected",
                "reason": "BLURRY_IMAGE",
                "prediction": "BLURRY",
                "sharpness_score": round(sharpness_score, 2),
                "blur_threshold": BLUR_THRESHOLD,
                "message": (
                    "Image is too blurry. "
                    "Please upload a sharper and clearer intraoral image."
                )
            }), 200

        # ----------------------------------
        # CHECK 2: EXISTING ORAL IMAGE GATE
        # ----------------------------------

        image_tensor = prepare_image(uploaded_file)

        with torch.no_grad():
            outputs = gate_model(image_tensor)
            probabilities = torch.softmax(outputs, dim=1)[0]
            predicted_index = torch.argmax(probabilities).item()

        prediction = GATE_CLASSES[predicted_index]
        confidence = probabilities[predicted_index].item() * 100

        if prediction.lower() == "invalid":

            print("Image rejected: invalid/non-oral image.")

            return jsonify({
                "status": "rejected",
                "reason": "INVALID_IMAGE",
                "prediction": "INVALID",
                "confidence": round(confidence, 2),
                "sharpness_score": round(sharpness_score, 2),
                "blur_threshold": BLUR_THRESHOLD,
                "message": "Please upload a valid intraoral image."
            }), 200

        # ----------------------------------
        # IMAGE ACCEPTED
        # ----------------------------------

        print("Image accepted. Ready for lesion analysis.")

        return jsonify({
            "status": "accepted",
            "reason": None,
            "prediction": "ORAL",
            "confidence": round(confidence, 2),
            "sharpness_score": round(sharpness_score, 2),
            "blur_threshold": BLUR_THRESHOLD,
            "message": (
                "Oral image accepted. "
                "Image sharpness check passed. "
                "Ready for lesion analysis."
            )
        }), 200

    except Exception as error:

        print("IMAGE GATE ERROR:", str(error))

        return jsonify({
            "success": False,
            "message": "Image validation failed."
        }), 500



# ==========================================
# API 2: THREE-CATEGORY LESION CLASSIFICATION
# NORMAL / PRE-CANCEROUS / CANCEROUS
# ==========================================

@app.route("/predict-lesion", methods=["POST"])
def predict_lesion():

    if "image" not in request.files:
        return jsonify({
            "success": False,
            "message": "No image uploaded"
        }), 400

    try:

        image_tensor = prepare_image(request.files["image"])

        with torch.no_grad():

            outputs = lesion_model(image_tensor)

            probabilities = torch.softmax(outputs, dim=1)[0]

        # Map original four-class scores to three categories
        final_probabilities = {}

        for final_category, original_classes in CLASS_GROUPS.items():

            combined_score = 0.0

            for original_class in original_classes:

                if original_class not in LESION_CLASSES:
                    raise ValueError(
                        f"Missing model class: {original_class}"
                    )

                index = LESION_CLASSES.index(original_class)

                combined_score += probabilities[index].item()

            final_probabilities[final_category] = round(
                combined_score * 100,
                2
            )

        # Select the category with the highest combined score
        prediction = max(
            final_probabilities,
            key=final_probabilities.get
        )

        confidence = final_probabilities[prediction]

        return jsonify({
            "success": True,
            "prediction": prediction,
            "confidence": confidence,
            "probabilities": final_probabilities,
            "message": (
                "Experimental AI classification only. "
                "This result is not a medical diagnosis."
            )
        }), 200

    except Exception as error:

        print("LESION CLASSIFICATION ERROR:", str(error))

        return jsonify({
            "success": False,
            "message": "Lesion classification failed."
        }), 500


# ==========================================
# HEALTH CHECK
# ==========================================

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "message": "ORALSCAN-AI Backend Running",
        "image_gate": "Loaded",
        "lesion_classifier": "Loaded",
        "blur_detection": "Enabled",
        "blur_threshold": BLUR_THRESHOLD,
        "device": str(DEVICE)
    })


# ==========================================
# RUN SERVER
# ==========================================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=5001,
        debug=False
    )
