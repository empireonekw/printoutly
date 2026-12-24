import { ApiError, route } from "@/lib/api";
import { connectDb } from "@/lib/db";
import { verifyEtsyWebhook } from "@/lib/etsy";
import { syncStore } from "@/lib/etsySync";
import Store from "@/models/Store";

// Etsy's own signed events. They only say "something changed", so we answer by syncing that shop.
export const POST = route(async (req) => {
  const raw = await req.text();
  if (raw.length > 100_000) throw new ApiError(413, "Payload too large.");
  if (!verifyEtsyWebhook(raw, req.headers, process.env.ETSY_WEBHOOK_SECRET)) throw new ApiError(401, "Signature check failed.");
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    throw new ApiError(400, "Payload is not valid JSON.");
  }
  if (!["order.paid", "order.canceled"].includes(event?.event_type)) return { ok: true };
  await connectDb();
  const store = await Store.findOne({ "etsy.shopId": Number(event.shop_id) || -1, "etsy.needsReconnect": { $ne: true } });
  // An error here makes Etsy send the event again later.
  if (store) await syncStore(store);
  return { ok: true };
});
