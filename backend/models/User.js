
import mongoose from "mongoose";
import { randomBytes } from "crypto";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["Doctor", "Patient"],
      default: "Patient",
    },

    patientId: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically generate a unique ID for every new patient.
userSchema.pre("validate", function () {
  if (this.role === "Patient" && !this.patientId) {
    this.patientId =
      "OS-" + randomBytes(6).toString("hex").toUpperCase();
  }
});

const User = mongoose.model("User", userSchema);

export default User;
