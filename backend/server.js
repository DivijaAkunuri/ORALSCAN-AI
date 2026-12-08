
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.use("/uploads", express.static("uploads"));

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "OralScan AI Backend Running",
  });
});

// Database readiness check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    server: "running",
    database:
      app.locals.databaseConnected ? "connected" : "disconnected",
  });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/upload", uploadRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Wait for MongoDB before accepting requests
    await connectDB();

    app.locals.databaseConnected = true;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log("MongoDB connection is ready.");
    });
  } catch (error) {
    console.error("Unable to start server:", error.message);
    process.exit(1);
  }
};

startServer();
