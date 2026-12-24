import Billing from "@/components/dashboard/Billing";
import { requirePageUser } from "@/lib/auth";
import { payments } from "@/lib/payments";
import Order from "@/models/Order";

export const metadata = { title: "Billing" };

export default async function BillingPage() {
  const user = await requirePageUser();
  const id = String(user._id);
  const [balance, entries, waiting] = await Promise.all([
    payments.getBalance(id),
    payments.listLedger(id),
    Order.find({ user: user._id, status: "awaiting_payment" }).select("costCents").lean(),
  ]);
  return <Billing balance={balance} entries={entries} waiting={{ count: waiting.length, cents: waiting.reduce((n, o) => n + o.costCents, 0) }} />;
}
