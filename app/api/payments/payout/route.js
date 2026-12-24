import { int, readJson, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { payments } from "@/lib/payments";

export const POST = route(async (req) => {
  const userId = String((await requireUser())._id);
  const { amountCents, idempotencyKey } = await readJson(req);
  int(amountCents, "Amount", { min: 100, max: 1e8 });
  const entry = await payments.payout({ userId, amountCents, idempotencyKey });
  return { entry, balance: await payments.getBalance(userId) };
});
