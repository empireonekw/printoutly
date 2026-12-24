import { ApiError, objectId, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { syncStore } from "@/lib/etsySync";
import { rateLimit } from "@/lib/rateLimit";
import Store from "@/models/Store";

export const POST = route(async (_req, { id }) => {
  const user = await requireUser();
  const store = await Store.findOne({ _id: objectId(id, "Store"), user: user._id });
  if (!store?.etsy?.shopId) throw new ApiError(404, "Store not found.");
  rateLimit(`etsy-sync:${store._id}`, 10, 5 * 60_000);
  return syncStore(store, { full: true });
});
