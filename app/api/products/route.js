import { readJson, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { randomId } from "@/lib/crypto";
import { readProduct } from "@/lib/products";
import Product from "@/models/Product";

export const GET = route(async () => {
  const user = await requireUser();
  return { products: await Product.find({ user: user._id, archived: false }).sort({ createdAt: -1 }) };
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = await readProduct(await readJson(req), user);
  const product = await Product.create({ ...data, user: user._id, sku: `P${randomId(4).toUpperCase()}` });
  return { product };
});
