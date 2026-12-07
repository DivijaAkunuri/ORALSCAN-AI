
import axios from "axios";
import FormData from "form-data";
import fs from "fs";

const AI_GATE_URL = "http://127.0.0.1:5001/predict";
const AI_LESION_URL = "http://127.0.0.1:5001/predict-lesion";

export const uploadImage = async (req, res) => {
  let imagePath = null;

  try {
    console.log("\n========== NEW SCREENING REQUEST ==========");

    if (!req.file) {
      console.log("ERROR: No file received");

      return res.status(400).json({
        success: false,
        message: "No image uploaded",
      });
    }

    imagePath = req.file.path;

    console.log("FILE RECEIVED:", req.file.originalname);
    console.log("FILE PATH:", imagePath);

    // ----------------------------------------
    // STAGE 1: IMAGE GATE
    // ----------------------------------------

    const gateForm = new FormData();

    gateForm.append("image", fs.createReadStream(imagePath), {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const gateResponse = await axios.post(
      AI_GATE_URL,
      gateForm,
      {
        headers: gateForm.getHeaders(),
        timeout: 60000,
      }
    );

    const gateResult = gateResponse.data;

    console.log("IMAGE GATE RESULT:", gateResult);

    if (gateResult.status === "rejected") {
      await fs.promises.unlink(imagePath).catch(() => {});

      return res.status(422).json({
        success: false,
        status: "rejected",
        prediction: "INVALID",
        confidence: gateResult.confidence,
        message: gateResult.message,
      });
    }

    if (gateResult.status !== "accepted") {
      throw new Error("Image Gate did not return an accepted status.");
    }

    // ----------------------------------------
    // STAGE 2: THREE-CATEGORY LESION CLASSIFIER
    // ----------------------------------------

    console.log("Sending image to lesion classifier...");

    const lesionForm = new FormData();

    lesionForm.append("image", fs.createReadStream(imagePath), {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const lesionResponse = await axios.post(
      AI_LESION_URL,
      lesionForm,
      {
        headers: lesionForm.getHeaders(),
        timeout: 120000,
      }
    );

    const lesionResult = lesionResponse.data;

    console.log("LESION CLASSIFICATION RESULT:", lesionResult);

    // ----------------------------------------
    // VALIDATE LESION RESPONSE
    // ----------------------------------------

    const scores = lesionResult.probabilities;

    const requiredCategories = [
      "Normal",
      "Pre-cancerous",
      "Cancerous",
    ];

    if (
      !lesionResult.success ||
      !scores ||
      !requiredCategories.every(
        (category) =>
          Number.isFinite(Number(scores[category]))
      )
    ) {
      throw new Error(
        "Flask lesion API did not return all three category scores: " +
        JSON.stringify(lesionResult)
      );
    }

    // ----------------------------------------
    // PATIENT INFORMATION
    // ----------------------------------------

    const {
      patientId,
      patientName,
      email,
      age,
      gender,
      lesionSite,
    } = req.body;

    const imageUrl = `/uploads/${req.file.filename}`;

    // ----------------------------------------
    // FINAL RESPONSE TO FRONTEND
    // ----------------------------------------

    const finalResponse = {
      success: true,
      status: "accepted",

      imageGate: {
        prediction: "ORAL",
        confidence: gateResult.confidence,
        message: gateResult.message,
      },

      lesionAnalysis: {
        prediction: lesionResult.prediction,
        confidence: lesionResult.confidence,
        probabilities: {
          Normal: Number(scores.Normal),
          "Pre-cancerous": Number(scores["Pre-cancerous"]),
          Cancerous: Number(scores.Cancerous),
        },
        message: lesionResult.message,
        experimental: true,
      },

      // Compatibility fields
      prediction: lesionResult.prediction,
      confidence: lesionResult.confidence,
      probabilities: {
        Normal: Number(scores.Normal),
        "Pre-cancerous": Number(scores["Pre-cancerous"]),
        Cancerous: Number(scores.Cancerous),
      },
      message: lesionResult.message,

      imageUrl,

      patient: {
        patientId: patientId || "UNKNOWN",
        patientName: patientName || "Unknown",
        email: email || "",
        age: age ? Number(age) : undefined,
        gender: gender || "",
        lesionSite: lesionSite || "",
      },
    };

    console.log("FINAL RESPONSE TO FRONTEND:", finalResponse);

    return res.status(200).json(finalResponse);

  } catch (error) {
    console.error(
      "SCREENING ERROR:",
      error.response?.data || error.message
    );

    if (imagePath) {
      await fs.promises.unlink(imagePath).catch(() => {});
    }

    if (
      error.code === "ECONNREFUSED" ||
      error.code === "ECONNABORTED" ||
      error.code === "ETIMEDOUT"
    ) {
      return res.status(503).json({
        success: false,
        message: "AI screening service is unavailable.",
        error: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to complete lesion screening.",
      error: error.response?.data?.message || error.message,
    });
  }
};
