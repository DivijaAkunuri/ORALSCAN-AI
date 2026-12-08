
import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import path from "path";
import User from "../models/User.js";
import Scan from "../models/Scan.js";

const AI_GATE_URL = "http://127.0.0.1:5001/predict";
const AI_LESION_URL = "http://127.0.0.1:5001/predict-lesion";

// ==========================================
// PATIENT: GET SCREENING STATISTICS
// ==========================================
export const getMyScreeningStats = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can access screening statistics.",
      });
    }

    const patientFilter = { user: req.user._id };

    const totalScreenings = await Scan.countDocuments(patientFilter);

    const latestScreening = await Scan.findOne(patientFilter)
      .sort({ createdAt: -1 })
      .select("prediction confidence createdAt patientId");

    const reports = await Scan.find(patientFilter)
      .sort({ createdAt: -1 })
      .select(
        "_id patientId patientName email age gender lesionSite imageUrl prediction confidence probabilities riskLevel createdAt"
      );

    return res.status(200).json({
      success: true,
      totalScreenings,
      latestStatus: latestScreening?.prediction || "No screenings yet",
      lastScreening: latestScreening?.createdAt || null,
      latestScreening,
      reports,
    });
  } catch (error) {
    console.error("SCREENING STATS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve screening statistics.",
    });
  }
};


// ==========================================
// PATIENT / DOCTOR: UPLOAD AND ANALYZE IMAGE
// ==========================================
export const uploadImage = async (req, res) => {
  let imagePath = null;

  try {
    console.log("\n========== NEW SCREENING REQUEST ==========");

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!["Patient", "Doctor"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to submit screenings.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No image uploaded.",
      });
    }

    imagePath = req.file.path;

    // Determine which patient owns this screening.
    let patient;

    if (req.user.role === "Patient") {
      patient = req.user;

      if (!patient.patientId) {
        await fs.promises.unlink(imagePath).catch(() => { });
        imagePath = null;

        return res.status(400).json({
          success: false,
          message: "Patient ID is missing. Please sign in again.",
        });
      }
    } else {
      const patientId = String(req.body.patientId || "")
        .trim()
        .toUpperCase();

      if (!patientId) {
        await fs.promises.unlink(imagePath).catch(() => { });
        imagePath = null;

        return res.status(400).json({
          success: false,
          message: "Please enter the patient's Patient ID.",
        });
      }

      patient = await User.findOne({
        patientId,
        role: "Patient",
      });

      if (!patient) {
        await fs.promises.unlink(imagePath).catch(() => { });
        imagePath = null;

        return res.status(404).json({
          success: false,
          message: "No patient found with this Patient ID.",
        });
      }
    }

    // IMAGE GATE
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
    console.log("========== IMAGE GATE RESULT ==========");
    console.log("Status:", gateResult.status);
    console.log("Reason:", gateResult.reason);
    console.log("Sharpness Score:", gateResult.sharpness_score);
    console.log("Blur Threshold:", gateResult.blur_threshold);
    console.log("Message:", gateResult.message);
    console.log("========================================");

    if (gateResult.status === "rejected") {
      await fs.promises.unlink(imagePath).catch(() => { });
      imagePath = null;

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

    // LESION CLASSIFIER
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
        (category) => Number.isFinite(Number(scores[category]))
      )
    ) {
      throw new Error(
        "Invalid lesion classifier response: " +
        JSON.stringify(lesionResult)
      );
    }

    // SCREENING DETAILS
    const { age, gender, lesionSite } = req.body;

    const imageUrl = `/uploads/${req.file.filename}`;

    const probabilities = {
      Normal: Number(scores.Normal),
      "Pre-cancerous": Number(scores["Pre-cancerous"]),
      Cancerous: Number(scores.Cancerous),
    };

    // SAVE SCREENING TO THE PATIENT'S ACCOUNT.
    // For doctor submissions, also record which doctor performed it.
    const scan = await Scan.create({
      user: patient._id,
      screenedBy:
        req.user.role === "Doctor" ? req.user._id : null,
      patientId: patient.patientId,
      patientName: patient.name,
      email: patient.email,
      age: age ? Number(age) : undefined,
      gender: gender || "",
      lesionSite: lesionSite || "",
      imageUrl,
      prediction: lesionResult.prediction,
      confidence: Number(lesionResult.confidence),
      probabilities: {
        normal: probabilities.Normal,
        precancerous: probabilities["Pre-cancerous"],
        cancerous: probabilities.Cancerous,
      },
      riskLevel: lesionResult.prediction,
    });

    const finalResponse = {
      success: true,
      status: "accepted",
      scanId: scan._id,
      createdAt: scan.createdAt,

      imageGate: {
        prediction: "ORAL",
        confidence: gateResult.confidence,
        message: gateResult.message,
      },

      lesionAnalysis: {
        prediction: lesionResult.prediction,
        confidence: lesionResult.confidence,
        probabilities,
        message: lesionResult.message,
        experimental: true,
      },

      prediction: lesionResult.prediction,
      confidence: lesionResult.confidence,
      probabilities,
      message: lesionResult.message,
      imageUrl,

      patient: {
        patientId: patient.patientId,
        patientName: patient.name,
        email: patient.email,
        age: age ? Number(age) : undefined,
        gender: gender || "",
        lesionSite: lesionSite || "",
      },
    };

    console.log(
      "SCREENING SAVED:",
      scan._id,
      "| Patient:",
      patient.patientId,
      "| Screened by:",
      req.user.role === "Doctor" ? req.user._id : "Patient"
    );

    return res.status(200).json(finalResponse);
  } catch (error) {
    console.error(
      "SCREENING ERROR:",
      error.response?.data || error.message
    );

    if (imagePath) {
      await fs.promises.unlink(imagePath).catch(() => { });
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


// ==========================================
// PATIENT: VIEW ONE SAVED REPORT
// ==========================================
export const getMyScreeningReport = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can access screening reports.",
      });
    }

    const report = await Scan.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Screening report not found.",
      });
    }

    return res.status(200).json({
      success: true,
      report,
    });
  } catch (error) {
    console.error("SINGLE SCREENING REPORT ERROR:", error);

    return res.status(404).json({
      success: false,
      message: "Unable to find this screening report.",
    });
  }
};


// ==========================================
// PATIENT: DELETE ONE SAVED REPORT
// ==========================================
export const deleteMyScreeningReport = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can delete screening reports.",
      });
    }

    const report = await Scan.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Screening report not found.",
      });
    }

    if (report.imageUrl) {
      const filename = path.basename(report.imageUrl);
      const imagePath = path.resolve("uploads", filename);

      if (fs.existsSync(imagePath)) {
        await fs.promises.unlink(imagePath);
      }
    }

    await report.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Screening report deleted successfully.",
    });
  } catch (error) {
    console.error("Delete screening error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete this screening report.",
    });
  }
};


// ==========================================
// DOCTOR: GET DASHBOARD STATISTICS
// ==========================================
export const getDoctorStats = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Doctor") {
      return res.status(403).json({
        success: false,
        message: "Only doctors can access these statistics.",
      });
    }

    const breakdown = await Scan.aggregate([
      {
        $group: {
          _id: {
            $toLower: {
              $trim: {
                input: { $ifNull: ["$prediction", ""] },
              },
            },
          },
          count: { $sum: 1 },
        },
      },
    ]);

    const counts = {
      normal: 0,
      precancerous: 0,
      cancerous: 0,
    };

    breakdown.forEach((item) => {
      switch (item._id) {
        case "normal":
          counts.normal += item.count;
          break;

        case "pre-cancerous":
        case "suspicious lesion":
          counts.precancerous += item.count;
          break;

        case "cancerous":
        case "oral cancer":
          counts.cancerous += item.count;
          break;

        default:
          console.log(
            "Unmapped screening classification:",
            item._id,
            item.count
          );
      }
    });

    const totalScreenings = await Scan.countDocuments();

    return res.status(200).json({
      success: true,
      totalScreenings,
      ...counts,
    });
  } catch (error) {
    console.error("DOCTOR STATS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve doctor statistics.",
    });
  }
};


// ==========================================
// DOCTOR: GET ONLY THIS DOCTOR'S SCREENINGS
// ==========================================
export const getDoctorReports = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Doctor") {
      return res.status(403).json({
        success: false,
        message: "Only doctors can access screening records.",
      });
    }

    const reports = await Scan.find({
      screenedBy: req.user._id,
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .select(
        "_id user patientId patientName email age gender lesionSite imageUrl prediction confidence probabilities riskLevel createdAt"
      );

    return res.status(200).json({
      success: true,
      reports,
    });
  } catch (error) {
    console.error("DOCTOR REPORTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve screening records.",
    });
  }
};


// ==========================================
// DOCTOR: SEARCH PATIENT BY PATIENT ID
// ==========================================
export const getDoctorPatientReports = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Doctor") {
      return res.status(403).json({
        success: false,
        message: "Only doctors can search patient records.",
      });
    }

    const patientId = String(req.params.patientId || "")
      .trim()
      .toUpperCase();

    if (!patientId) {
      return res.status(400).json({
        success: false,
        message: "Please provide a Patient ID.",
      });
    }

    const patient = await User.findOne({
      patientId,
      role: "Patient",
    }).select("name email patientId");

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "No patient found with this Patient ID.",
      });
    }

    const reports = await Scan.find({
      user: patient._id,
    })
      .sort({ createdAt: -1 })
      .select(
        "_id user patientId patientName email age gender lesionSite imageUrl prediction confidence probabilities riskLevel createdAt"
      );

    return res.status(200).json({
      success: true,
      patient: {
        name: patient.name,
        email: patient.email,
        patientId: patient.patientId,
      },
      totalScreenings: reports.length,
      reports,
    });
  } catch (error) {
    console.error("DOCTOR PATIENT SEARCH ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to search patient records.",
    });
  }
};


// ==========================================
// DOCTOR: VIEW ONE OF THEIR OWN SCREENINGS
// ==========================================
export const getDoctorScreeningReport = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Doctor") {
      return res.status(403).json({
        success: false,
        message: "Only doctors can view screening reports.",
      });
    }

    const report = await Scan.findOne({
      _id: req.params.id,
      screenedBy: req.user._id,
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Your screening report was not found.",
      });
    }

    return res.status(200).json({
      success: true,
      report,
    });
  } catch (error) {
    console.error("DOCTOR SINGLE REPORT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve this screening report.",
    });
  }
};


// ==========================================
// DOCTOR: DELETE ONE OF THEIR OWN SCREENINGS
// ==========================================
export const deleteDoctorScreeningReport = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "Doctor") {
      return res.status(403).json({
        success: false,
        message: "Only doctors can delete screening reports.",
      });
    }

    const report = await Scan.findOne({
      _id: req.params.id,
      screenedBy: req.user._id,
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Your screening report was not found.",
      });
    }

    const imagePath = report.imageUrl
      ? path.resolve("uploads", path.basename(report.imageUrl))
      : null;

    await report.deleteOne();

    if (imagePath) {
      await fs.promises.unlink(imagePath).catch((error) => {
        if (error.code !== "ENOENT") {
          console.error("SCREENING IMAGE DELETE ERROR:", error);
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: "Screening report deleted successfully.",
    });
  } catch (error) {
    console.error("DOCTOR DELETE REPORT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete this screening report.",
    });
  }
};
