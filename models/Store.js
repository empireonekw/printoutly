import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true },
    platform: { type: String, enum: ["shopify", "etsy", "woocommerce"], required: true },
    url: { type: String, default: "" },
    secretEnc: { type: String, required: true, select: false },
    autoProduce: { type: Boolean, default: false },
    lastEventAt: Date,
  },
  { timestamps: true }
);

export default mongoose.models.Store || mongoose.model("Store", schema);
