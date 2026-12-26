import mongoose from "mongoose";
import { defineModel } from "../lib/model.js";

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    businessName: { type: String, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["merchant", "admin"], default: "merchant" },
    // Set in the admin panel. A suspended account cannot log in and its shops stop sending orders.
    suspendedAt: Date,
    suspendReason: String,
    // Logins from before this moment no longer count.
    sessionsFrom: Date,
    adminNote: { type: String, default: "" },
  },
  { timestamps: true }
);

export default defineModel("User", schema);
