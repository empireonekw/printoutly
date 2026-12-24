import mongoose from "mongoose";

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
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Product || mongoose.model("Product", schema);
