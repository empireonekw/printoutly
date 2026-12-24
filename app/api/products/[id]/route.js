import { ApiError, objectId, readJson, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { readProduct } from "@/lib/products";
import Product from "@/models/Product";

async function ownProduct(id) {
  const user = await requireUser();
  const product = await Product.findOne({ _id: objectId(id, "Product"), user: user._id });
  if (!product) throw new ApiError(404, "Product not found.");
  return { user, product };
}

export const GET = route(async (_req, { id }) => ({ product: (await ownProduct(id)).product }));

export const PATCH = route(async (req, { id }) => {
  const { user, product } = await ownProduct(id);
  product.set(await readProduct(await readJson(req), user));
  await product.save();
  return { product };
});

// Archived, not deleted: live listings with this SKU can still be fulfilled.
export const DELETE = route(async (_req, { id }) => {
  const { product } = await ownProduct(id);
  product.archived = true;
  await product.save();
  return { ok: true };
});
