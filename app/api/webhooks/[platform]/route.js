import { ApiError, route } from "@/lib/api";
import { decrypt } from "@/lib/crypto";
import { connectDb } from "@/lib/db";
import { createOrder } from "@/lib/orders";
import { parseOrder, platforms, verifySignature } from "@/lib/webhooks";
import Store from "@/models/Store";
import User from "@/models/User";

export const POST = route(async (req, { platform }) => {
  if (!Object.hasOwn(platforms, platform)) throw new ApiError(404, "Unknown platform.");
  const storeId = new URL(req.url).searchParams.get("store") || "";
  // The signature covers the exact bytes sent, so read text before parsing.
  const raw = await req.text();
  if (raw.length > 1_000_000) throw new ApiError(413, "Payload too large.");

  await connectDb();
  const store = /^[a-f\d]{24}$/i.test(storeId)
    ? await Store.findOne({ _id: storeId, platform }).select("+secretEnc")
    : null;
  // Same answer for an unknown store and a bad signature, so ids cannot be probed.
  if (!store || !verifySignature(raw, req.headers.get(platforms[platform].header), decrypt(store.secretEnc))) {
    throw new ApiError(401, "Signature check failed.");
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new ApiError(400, "Payload is not valid JSON.");
  }
  const parsed = parseOrder(platform, body);
  if (!parsed) throw new ApiError(400, "Payload does not look like an order.");

  const user = await User.findById(store.user);
  if (!user) throw new ApiError(401, "Signature check failed.");
  if (user.suspendedAt) throw new ApiError(403, "This Printoutly account is suspended.");
  await Store.updateOne({ _id: store._id }, { lastEventAt: new Date() });
  const { order, duplicate } = await createOrder({ user, store, ...parsed });
  return { orderId: order._id, number: order.number, status: order.status, duplicate };
});
