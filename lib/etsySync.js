import { etsyCall, etsyReady } from "./etsy.js";
import { cancelOrder, createOrder } from "./orders.js";
import { parseOrder } from "./webhooks.js";
import Order from "../models/Order.js";
import Store from "../models/Store.js";
import User from "../models/User.js";

const PAGE = 100;
const STALE_MS = 5 * 60_000;
const LOOK_BACK_MS = 30 * 24 * 3600_000;

/** What an Etsy receipt means for us: "cancel", "import" or null (nothing to do). */
export function receiptAction(r, connectedAt) {
  const status = String(r.status || "").toLowerCase();
  if (["canceled", "cancelled", "fully refunded"].includes(status)) return "cancel";
  if (!r.is_paid || r.is_shipped || status === "payment processing") return null;
  // Orders from before connecting may already be handled some other way.
  return (r.created_timestamp ?? r.create_timestamp ?? 0) * 1000 >= new Date(connectedAt).getTime() ? "import" : null;
}

/**
 * Brings in orders changed since the last sync. Safe to repeat: receipts are unique per store.
 * `full` looks back 30 days, so orders skipped for a missing SKU are found once it is fixed.
 */
export async function syncStore(store, { full = false } = {}) {
  const user = await User.findById(store.user);
  // Nothing is lost: the sync carries on from the same place once the account is restored.
  if (!user || user.suspendedAt) return { added: 0, cancelled: 0, unmatched: 0 };
  const started = Date.now();
  const connected = new Date(store.etsy.connectedAt).getTime();
  const since = full ? Math.max(connected, started - LOOK_BACK_MS) : new Date(store.etsy.cursor || connected).getTime();
  const result = { added: 0, cancelled: 0, unmatched: 0 };

  // Oldest first: orders that change while we read can only repeat, never be missed.
  for (let offset = 0; ; offset += PAGE) {
    const query = new URLSearchParams({ min_last_modified: Math.floor(since / 1000), sort_on: "created", sort_order: "asc", limit: PAGE, offset });
    const { results = [] } = await etsyCall(store._id, `/shops/${store.etsy.shopId}/receipts?${query}`);
    for (const receipt of results) {
      const action = receiptAction(receipt, connected);
      if (action === "cancel") {
        const order = await Order.findOne({ user: user._id, store: store._id, externalOrderId: String(receipt.receipt_id), status: { $in: ["awaiting_payment", "ready", "in_production"] } });
        if (order) {
          try {
            await cancelOrder(order);
            result.cancelled++;
          } catch (err) {
            // Another sync cancelled it, or it shipped, a moment ago.
            if (err.status !== 409) throw err;
          }
        }
      } else if (action === "import") {
        const parsed = parseOrder("etsy", receipt);
        if (!parsed) continue;
        try {
          const { duplicate } = await createOrder({ user, store, ...parsed, etsyReceiptId: receipt.receipt_id });
          if (!duplicate) result.added++;
        } catch (err) {
          // Not our products, or a line we cannot print. One such order must not block the rest.
          if (!err.status || err.status >= 500) throw err;
          result.unmatched++;
        }
      }
    }
    if (results.length < PAGE) break;
  }

  await Store.updateOne({ _id: store._id }, {
    // A few minutes of overlap covers clock differences.
    $set: { "etsy.cursor": new Date(started - STALE_MS), "etsy.syncedAt": new Date(), ...(result.added && { lastEventAt: new Date() }) },
  });
  return result;
}

/** Runs after a dashboard page is sent: catches up any Etsy shop not checked in the last 5 minutes. */
export async function syncStaleStores(userId) {
  if (!etsyReady()) return;
  try {
    for (;;) {
      const old = new Date(Date.now() - STALE_MS);
      // Claiming moves syncedAt, so two open tabs never sync the same shop together.
      const store = await Store.findOneAndUpdate(
        { user: userId, "etsy.shopId": { $exists: true }, "etsy.needsReconnect": { $ne: true }, "etsy.syncedAt": { $lt: old } },
        { $set: { "etsy.syncedAt": new Date() } },
        { returnDocument: "after" }
      );
      if (!store) return;
      await syncStore(store).catch((err) => console.error(`[etsy] sync of ${store.name} failed: ${err.message}`));
    }
  } catch (err) {
    console.error("[etsy] background sync failed:", err.message);
  }
}
