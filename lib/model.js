import mongoose from "mongoose";

/**
 * Registers a model once. In development the file runs again after an edit, and the new schema must
 * replace the old one: mongoose silently drops any field the registered schema does not know.
 */
export function defineModel(name, schema) {
  if (process.env.NODE_ENV === "development" && mongoose.models[name]) mongoose.deleteModel(name);
  return mongoose.models[name] || mongoose.model(name, schema);
}
