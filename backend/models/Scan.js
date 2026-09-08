import mongoose from "mongoose";

const scanSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: true,
    },

    patientName: {
      type: String,
      default: "Unknown",
    },

    email: {
      type: String,
      default: "",
    },

    age: {
      type: Number,
    },

    gender: {
      type: String,
    },

    lesionSite: {
      type: String,
    },

    imageUrl: {
      type: String,
      required: true,
    },

    prediction: {
      type: String,
      default: "Pending",
    },

    confidence: {
      type: Number,
      default: 0,
    },

    probabilities: {
      precancerous: {
        type: Number,
        default: 0,
      },

      normal: {
        type: Number,
        default: 0,
      },

      cancerous: {
        type: Number,
        default: 0,
      },
    },

    riskLevel: {
      type: String,
      default: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

const Scan = mongoose.model("Scan", scanSchema);

export default Scan;