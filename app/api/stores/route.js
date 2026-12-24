import { ApiError, readJson, route, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { encrypt, randomId } from "@/lib/crypto";
import { platforms } from "@/lib/webhooks";
import Store from "@/models/Store";

export const GET = route(async () => {
  const user = await requireUser();
  return { stores: await Store.find({ user: user._id }).sort({ createdAt: -1 }) };
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req);
  if (!Object.hasOwn(platforms, String(body.platform))) throw new ApiError(400, "Choose Shopify, Etsy or WooCommerce.");
  const name = str(body.name, "Store name", { max: 80 });
  const url = str(body.url, "Store address", { max: 200, optional: true });
  // Platforms that issue their own signing secret (Shopify) let the merchant paste it in.
  const secret = str(body.secret, "Signing secret", { min: 8, max: 200, optional: true }) || `whsec_${randomId(24)}`;
  const store = await Store.create({ user: user._id, name, url, platform: body.platform, secretEnc: encrypt(secret) });
  return { store: { _id: store._id, name: store.name }, secret };
});
