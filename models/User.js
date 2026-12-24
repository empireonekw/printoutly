import mongoose from "mongoose";
import { defineModel } from "../lib/model.js";

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    businessName: { type: String, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["merchant", "admin"], default: "merchant" },
  },
  { timestamps: true }
);

export default defineModel("User", schema);
