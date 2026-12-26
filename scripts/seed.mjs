// Creates the catalog plus one merchant and one admin account. Safe to run again:
// it only adds or updates its own records and never deletes anything.
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb } from "../lib/db.js";
import CatalogItem from "../models/CatalogItem.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import { CATALOG } from "../lib/catalogData.js";
import { templateLayers } from "../lib/design.js";

const password = process.env.DEMO_PASSWORD;
if (!password || password.length < 8) throw new Error("Set DEMO_PASSWORD (8+ characters) in .env.local first.");

await connectDb();
// Prices are only set the first time. After that they belong to the admin panel.
await Promise.all(CATALOG.map(({ slug, baseCents, shippingCents, suggestedCents, ...data }) =>
  CatalogItem.updateOne({ slug }, { $set: data, $setOnInsert: { baseCents, shippingCents, suggestedCents } }, { upsert: true })));

const passwordHash = await bcrypt.hash(password, 11);
const account = (email, data) =>
  User.findOneAndUpdate({ email }, { $set: { ...data, passwordHash } }, { upsert: true, returnDocument: "after" });
const merchant = await account("merchant@printoutly.test", { name: "Robin Vale", businessName: "Vale Goods", role: "merchant" });
await account("admin@printoutly.test", { name: "Print Floor", businessName: "Printoutly", role: "admin" });

const starters = [
  ["DEMOTEE", "classic-tee", "Sunday Club Tee", "sunday", ["Sand", "White", "Sky"], 2800],
  ["DEMOHOOD", "pullover-hoodie", "Night Shift Hoodie", "star", ["Ink", "Forest"], 5400],
  ["DEMOTOTE", "canvas-tote", "Bloom Dept. Tote", "bloom", ["Natural"], 2400],
];
for (const [sku, slug, title, template, cols, retailCents] of starters) {
  const item = await CatalogItem.findOne({ slug });
  await Product.updateOne({ sku }, { $setOnInsert: { sku, user: merchant._id, catalogItem: item._id, mockup: item.mockup, title, layers: templateLayers(template), colors: cols, retailCents } }, { upsert: true });
}
console.log(`Seeded ${CATALOG.length} catalog items and 2 accounts: merchant@printoutly.test, admin@printoutly.test (password: DEMO_PASSWORD in .env.local)`);
await mongoose.disconnect();
