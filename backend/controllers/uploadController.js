import Scan from "../models/Scan.js";

export const uploadImage = async (req, res) => {
  try {
    console.log("📦 FILE RECEIVED:", req.file);

    // Check if image was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No image uploaded",
      });
    }

    // Get patient information from request
    const {
      patientId,
      patientName,
      email,
      age,
      gender,
      lesionSite,
    } = req.body;

    // Temporary demo AI result
    // --------------------------------
    // We will replace this with the
    // real trained model later.
    // --------------------------------

    const prediction = "Pre-cancerous Lesion";

    const probabilities = {
      precancerous: 78.4,
      normal: 14.2,
      cancerous: 7.4,
    };

    const confidence = probabilities.precancerous;

    const riskLevel = "Moderate Risk";

    // Image URL
    const imageUrl = `/uploads/${req.file.filename}`;

    // Save screening to MongoDB
    const scan = await Scan.create({
      patientId: patientId || "UNKNOWN",

      patientName: patientName || "Unknown",

      email: email || "",

      age: age ? Number(age) : undefined,

      gender: gender || "",

      lesionSite: lesionSite || "",

      imageUrl,

      prediction,

      confidence,

      probabilities,

      riskLevel,
    });

    console.log("✅ SCAN SAVED:", scan._id);

    // Return result
    return res.status(201).json({
      success: true,

      message: "Image uploaded and screening created successfully",

      scan,
    });

  } catch (error) {
    console.error("❌ UPLOAD ERROR:", error);

    return res.status(500).json({
      success: false,

      message: "Failed to process screening",

      error: error.message,
    });
  }
};