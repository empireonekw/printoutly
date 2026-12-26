import mongoose from "mongoose";
import { defineModel } from "../lib/model.js";

// Who did what in the admin panel. Only ever added to.
const schema = new mongoose.Schema({
  admin: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  adminName: String,
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  text: { type: String, required: true },
  at: { type: Date, default: Date.now, index: true },
});

export default defineModel("AdminLog", schema);
