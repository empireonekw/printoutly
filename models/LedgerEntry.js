import mongoose from "mongoose";
import { defineModel } from "../lib/model.js";

// Durable audit copy of what the payment gateway did. The gateway stays the source of truth.
const schema = new mongoose.Schema({
  entryId: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: ["topup", "hold", "capture", "release", "refund", "payout", "adjustment"], required: true },
  amountCents: { type: Number, required: true },
  availableAfter: Number,
  heldAfter: Number,
  orderId: String,
  memo: String,
  at: { type: Date, required: true },
});

export default defineModel("LedgerEntry", schema);
