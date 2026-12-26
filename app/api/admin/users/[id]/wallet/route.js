import { logAdmin } from "@/lib/admin";
import { ApiError, int, objectId, readJson, route, str } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { money } from "@/lib/format";
import { retryWaitingOrders } from "@/lib/orders";
import { payments } from "@/lib/payments";
import User from "@/models/User";

// Adds money to a wallet, or takes it out when the amount is negative. The user sees the reason.
export const POST = route(async (req, { id }) => {
  const admin = await requireUser("admin");
  const body = await readJson(req);
  const user = await User.findById(objectId(id, "User"));
  if (!user) throw new ApiError(404, "User not found.");
  const amountCents = int(body.amountCents, "Amount", { min: -1_000_000, max: 1_000_000 });
  if (!amountCents) throw new ApiError(400, "Enter an amount.");
  const memo = str(body.reason, "Reason", { max: 120 });
  const userId = String(user._id);
  const entry = await payments.adjust({ userId, amountCents, memo, idempotencyKey: `admin:${str(body.idempotencyKey, "Idempotency key", { max: 100 })}` });
  if (!entry.replayed) await logAdmin(admin, `${amountCents > 0 ? "Added" : "Took"} ${money(Math.abs(amountCents))} ${amountCents > 0 ? "to" : "from"} the wallet: ${memo}`, user._id);
  const funded = amountCents > 0 ? await retryWaitingOrders(user._id) : 0;
  return { funded, balance: await payments.getBalance(userId) };
});
