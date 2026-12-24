import { int, readJson, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { retryWaitingOrders } from "@/lib/orders";
import { payments } from "@/lib/payments";

export const POST = route(async (req) => {
  const userId = String((await requireUser())._id);
  const { amountCents, idempotencyKey } = await readJson(req);
  int(amountCents, "Amount", { min: 500, max: 1_000_000 });
  const entry = await payments.topUp({ userId, amountCents, idempotencyKey });
  const funded = await retryWaitingOrders(userId);
  return { entry, funded, balance: await payments.getBalance(userId) };
});
