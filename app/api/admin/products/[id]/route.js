import { logAdmin } from "@/lib/admin";
import { ApiError, objectId, readJson, route, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import Product from "@/models/Product";

// Taking a product down stops new orders for it. The merchant still sees it, with the reason.
export const PATCH = route(async (req, { id }) => {
  const admin = await requireUser("admin");
  const body = await readJson(req);
  if (typeof body.blocked !== "boolean") throw new ApiError(400, "Say whether to take the product down.");
  const product = await Product.findById(objectId(id, "Product"));
  if (!product) throw new ApiError(404, "Product not found.");
  product.blocked = body.blocked;
  product.blockReason = body.blocked ? str(body.reason, "Reason", { max: 300 }) : undefined;
  await product.save();
  await logAdmin(admin, body.blocked ? `Took down "${product.title}": ${product.blockReason}` : `Put back "${product.title}"`, product.user);
  return { ok: true };
});
