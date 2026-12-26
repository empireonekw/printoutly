import mongoose from "mongoose";
import { defineModel } from "../lib/model.js";

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    catalogItem: { type: mongoose.Schema.Types.ObjectId, ref: "CatalogItem", required: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    sku: { type: String, required: true, unique: true },
    mockup: { type: String, required: true },
    layers: { type: [mongoose.Schema.Types.Mixed], default: [] },
    colors: { type: [String], default: [] },
    retailCents: { type: Number, required: true },
    stores: [{ type: mongoose.Schema.Types.ObjectId, ref: "Store" }],
    // Etsy listings made from this product. done: false means a draft that stopped halfway.
    etsy: [{ _id: false, shopId: Number, listingId: Number, done: Boolean, at: Date }],
    archived: { type: Boolean, default: false },
    // Taken down by an admin. Unlike archived products, orders for it are refused.
    blocked: { type: Boolean, default: false },
    blockReason: String,
  },
  { timestamps: true }
);

export default defineModel("Product", schema);
