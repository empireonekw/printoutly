import { ApiError, int, objectId, str } from "./api.js";
import { sanitizeLayers } from "./design.js";
import CatalogItem from "../models/CatalogItem.js";
import Store from "../models/Store.js";

export const variantSku = (product, color, size) =>
  `${product.sku}-${color}-${size}`.toUpperCase().replace(/[^A-Z0-9-]+/g, "");

/** Validates product input from the editor. Shared by create and update. */
export async function readProduct(body, user) {
  const item = await CatalogItem.findById(objectId(body.catalogItem, "Catalog item"));
  if (!item) throw new ApiError(404, "Catalog item not found.");
  const layers = sanitizeLayers(body.layers);
  if (!layers.length) throw new ApiError(400, "Add text, a shape or an image before saving.");
  const colors = item.colors.map((c) => c.name).filter((n) => Array.isArray(body.colors) && body.colors.includes(n));
  if (!colors.length) throw new ApiError(400, "Pick at least one color to sell.");
  const wanted = Array.isArray(body.stores) ? body.stores.map((s) => objectId(s, "Store")) : [];
  const stores = (await Store.find({ _id: { $in: wanted }, user: user._id })).map((s) => s._id);
  const dearest = item.baseCents + Math.max(...item.sizes.map((s) => s.extraCents));
  const retailCents = int(body.retailCents, "Price", { min: 1, max: 1_000_000 });
  if (retailCents < dearest) {
    throw new ApiError(400, `Price must cover the largest size, which costs $${(dearest / 100).toFixed(2)} to make.`);
  }
  return {
    catalogItem: item._id,
    mockup: item.mockup,
    title: str(body.title, "Product name", { max: 100 }),
    description: str(body.description, "Description", { max: 2000, optional: true }),
    layers,
    colors,
    stores,
    retailCents,
  };
}
