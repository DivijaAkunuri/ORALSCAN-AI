
import express from "express";
import upload from "../middleware/multer.js";
import protect from "../middleware/authMiddleware.js";

import {
  uploadImage,
  getMyScreeningStats,
  getMyScreeningReport,
  deleteMyScreeningReport,
  getDoctorStats,
  getDoctorReports,
  getDoctorPatientReports,
  getDoctorScreeningReport,
  deleteDoctorScreeningReport,
} from "../controllers/uploadController.js";

const router = express.Router();

// ==========================================
// PATIENT STATISTICS
// ==========================================
router.get("/my-stats", protect, getMyScreeningStats);

// ==========================================
// DOCTOR ROUTES
// ==========================================
router.get("/doctor-stats", protect, getDoctorStats);

router.get("/doctor-reports", protect, getDoctorReports);

router.get(
  "/doctor-patient/:patientId",
  protect,
  getDoctorPatientReports
);

router.get(
  "/doctor-report/:id",
  protect,
  getDoctorScreeningReport
);

router.delete(
  "/doctor-report/:id",
  protect,
  deleteDoctorScreeningReport
);

// ==========================================
// PATIENT INDIVIDUAL REPORTS
// ==========================================
router.get("/:id", protect, getMyScreeningReport);

router.delete("/:id", protect, deleteMyScreeningReport);

// ==========================================
// PATIENT IMAGE UPLOAD
// ==========================================
router.post(
  "/image",
  protect,
  upload.single("image"),
  uploadImage
);

export default router;
