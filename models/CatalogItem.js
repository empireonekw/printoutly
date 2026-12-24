import mongoose from "mongoose";
import { defineModel } from "../lib/model.js";

const schema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  category: { type: String, required: true },
  departments: { type: [String], default: [] },
  tags: { type: [String], default: [] },
  mockup: { type: String, required: true },
  description: String,
  details: [String],
  baseCents: { type: Number, required: true },
  shippingCents: { type: Number, required: true },
  suggestedCents: { type: Number, required: true },
  leadDays: { type: String, default: "2-4" },
  colors: [{ _id: false, name: String, hex: String }],
  sizes: [{ _id: false, name: String, extraCents: { type: Number, default: 0 } }],
  sort: { type: Number, default: 0 },
});

export default defineModel("CatalogItem", schema);
