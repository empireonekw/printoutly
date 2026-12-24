import mongoose from "mongoose";
import { defineModel } from "../lib/model.js";

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true },
    platform: { type: String, enum: ["shopify", "etsy", "woocommerce"], required: true },
    url: { type: String, default: "" },
    secretEnc: { type: String, required: true, select: false },
    autoProduce: { type: Boolean, default: false },
    lastEventAt: Date,
    // Only on shops connected by signing in with Etsy.
    etsy: {
      shopId: Number,
      tokenEnc: { type: String, select: false },
      tokenExpiresAt: Date,
      scopes: String,
      needsReconnect: Boolean,
      connectedAt: Date,
      cursor: Date,
      syncedAt: Date,
    },
  },
  { timestamps: true }
);

// One Etsy shop belongs to one account, or its orders would be printed twice.
schema.index({ "etsy.shopId": 1 }, { unique: true, sparse: true });

export default defineModel("Store", schema);
