import { plain } from "./api.js";
import CatalogItem from "../models/CatalogItem.js";
import Store from "../models/Store.js";

export async function editorData(user) {
  const [items, stores] = await Promise.all([
    CatalogItem.find().sort({ sort: 1 }).lean(),
    Store.find({ user: user._id }).select("name platform").lean(),
  ]);
  return plain({ items, stores });
}
