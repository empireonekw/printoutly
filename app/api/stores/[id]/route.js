import { ApiError, objectId, readJson, route, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { decrypt } from "@/lib/crypto";
import { revokeAccess } from "@/lib/etsy";
import Product from "@/models/Product";
import Store from "@/models/Store";

async function ownStore(id) {
  const user = await requireUser();
  const store = await Store.findOne({ _id: objectId(id, "Store"), user: user._id }).select("+secretEnc +etsy.tokenEnc");
  if (!store) throw new ApiError(404, "Store not found.");
  return store;
}

export const GET = route(async (_req, { id }) => {
  const store = await ownStore(id);
  return { store: { _id: store._id, name: store.name, platform: store.platform }, secret: decrypt(store.secretEnc) };
});

export const PATCH = route(async (req, { id }) => {
  const store = await ownStore(id);
  const body = await readJson(req);
  if (body.name !== undefined) store.name = str(body.name, "Store name", { max: 80 });
  if (typeof body.autoProduce === "boolean") store.autoProduce = body.autoProduce;
  await store.save();
  return { ok: true };
});

export const DELETE = route(async (_req, { id }) => {
  const store = await ownStore(id);
  await Product.updateMany({ user: store.user }, { $pull: { stores: store._id } });
  await store.deleteOne();
  if (store.etsy?.tokenEnc) await revokeAccess(store.etsy.tokenEnc);
  return { ok: true };
});
