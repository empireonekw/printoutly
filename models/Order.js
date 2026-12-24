import mongoose from "mongoose";
import { defineModel } from "../lib/model.js";

const { ObjectId } = mongoose.Schema.Types;

const schema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: "User", required: true },
    store: { type: ObjectId, ref: "Store", default: null },
    storeName: { type: String, default: "Manual order" },
    platform: { type: String, default: "manual" },
    externalOrderId: { type: String, required: true },
    number: { type: String, required: true },
    // Set on orders read from Etsy, never on test orders: tracking is sent back to this receipt.
    etsyReceiptId: Number,
    customer: { name: String, email: String, address: String, city: String, country: String },
    items: [
      {
        _id: false,
        product: { type: ObjectId, ref: "Product" },
        title: String,
        sku: String,
        mockup: String,
        color: { name: String, hex: String },
        size: String,
        quantity: Number,
        unitCostCents: Number,
        unitRetailCents: Number,
      },
    ],
    shippingCents: Number,
    costCents: Number,
    retailCents: Number,
    status: {
      type: String,
      enum: ["awaiting_payment", "ready", "in_production", "shipped", "delivered", "cancelled"],
      default: "awaiting_payment",
    },
    payment: { type: String, enum: ["unpaid", "authorized", "captured", "released", "refunded"], default: "unpaid" },
    tracking: { type: String, default: "" },
    timeline: [{ _id: false, at: { type: Date, default: Date.now }, text: String }],
  },
  { timestamps: true }
);

// One order per external id per store: this is what makes webhooks idempotent.
schema.index({ user: 1, store: 1, externalOrderId: 1 }, { unique: true });
schema.index({ user: 1, createdAt: -1 });

export default defineModel("Order", schema);
