import Link from "next/link";
import { LogList, Stats, Table } from "@/components/admin/Parts";
import SalesChart from "@/components/dashboard/SalesChart";
import { Icon, PageHeader } from "@/components/ui";
import { DAY, requireAdminPage } from "@/lib/admin";
import { plain } from "@/lib/api";
import { day, dayTime, fullDate, money } from "@/lib/format";
import { payments } from "@/lib/payments";
import AdminLog from "@/models/AdminLog";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Store from "@/models/Store";
import User from "@/models/User";

export const metadata = { title: "Admin" };

export default async function Admin() {
  await requireAdminPage();
  const now = Date.now();
  const month = { $gte: new Date(now - 30 * DAY) };
  const [users, newUsers, suspended, byStatus, recent, products, stores, broken, wallets, latest, log] = await Promise.all([
    User.countDocuments({ role: "merchant" }),
    User.countDocuments({ role: "merchant", createdAt: month }),
    User.countDocuments({ suspendedAt: { $exists: true } }),
    Order.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Order.find({ payment: "captured", createdAt: month }).select("costCents retailCents createdAt").lean(),
    Product.countDocuments({ archived: false }),
    Store.countDocuments(),
    Store.countDocuments({ "etsy.needsReconnect": true }),
    payments.getTotals(),
    User.find({ role: "merchant" }).sort({ createdAt: -1 }).limit(6).lean(),
    AdminLog.find().sort({ at: -1 }).limit(5).populate("user", "name businessName").lean(),
  ]);
  const n = Object.fromEntries(byStatus.map((s) => [s._id, s.n]));
  const charged = recent.reduce((sum, o) => sum + o.costCents, 0);
  const days = Array.from({ length: 14 }, (_, i) => ({ label: day(now - (13 - i) * DAY), cents: 0, orders: 0 }));
  for (const o of recent) {
    const slot = days.find((d) => d.label === day(o.createdAt));
    if (slot) { slot.cents += o.costCents; slot.orders++; }
  }
  const todo = [
    [n.in_production, "to print and ship", "/orders?status=in_production"],
    [n.shipped, "on the way, not marked delivered", "/orders?status=shipped"],
    [n.ready, "paid, waiting for the seller to start", "/orders?status=ready"],
    [n.awaiting_payment, "waiting for wallet funds", "/orders?status=awaiting_payment"],
  ].filter(([count]) => count);

  return (
    <>
      <PageHeader title="Admin" sub="Everything on Printoutly in one place."><Link href="/admin/users" className="btn btn-primary"><Icon name="users" />All users</Link></PageHeader>
      <Stats items={[
        ["Sellers", users, `${newUsers} joined in 30 days${suspended ? `, ${suspended} suspended` : ""}`],
        ["Charged for orders, 30 days", money(charged), `${recent.length} ${recent.length === 1 ? "order" : "orders"}`],
        ["Money in wallets", money(wallets.available + wallets.held), `${money(wallets.held)} reserved for orders`],
        ["Products", products, `${stores} connected ${stores === 1 ? "store" : "stores"}${broken ? `, ${broken} need reconnecting` : ""}`],
      ]} />
      <div className="mt-6 grid gap-6 *:min-w-0 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="panel p-6">
          <div className="mb-7 flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-xl">Charged for orders, last 14 days</h2><p className="num text-soft">{money(days.reduce((sum, d) => sum + d.cents, 0))} in total</p></div>
          <SalesChart days={days} label="Charged" />
        </section>
        <section className="panel p-6">
          <h2 className="mb-3 text-xl">Open orders</h2>
          {todo.length ? (
            <ul className="divide-y divide-line">
              {todo.map(([count, label, to]) => <li key={to}><Link href={to} className="flex items-center gap-4 py-3 hover:bg-mist"><b className="num min-w-8 text-2xl">{count}</b><span className="flex-1">{label}</span><Icon name="arrow" size={18} /></Link></li>)}
            </ul>
          ) : <p className="text-soft">Nothing is waiting right now.</p>}
        </section>
      </div>
      <div className="mt-8 grid gap-8 *:min-w-0 xl:grid-cols-2">
        <section>
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl">Newest sellers</h2><Link href="/admin/users" className="link">All users</Link></div>
          <Table head={[["Name"], ["Email"], ["Joined"]]} min="min-w-[440px]" empty={!latest.length && "Nobody has signed up yet."}>
            {latest.map((u) => <tr key={String(u._id)} className="hover:bg-mist"><td><Link href={`/admin/users/${u._id}`} className="link">{u.name}</Link></td><td>{u.email}</td><td className="whitespace-nowrap">{fullDate(u.createdAt)}</td></tr>)}
          </Table>
        </section>
        <section>
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl">Admin activity</h2><Link href="/admin/activity" className="link">All activity</Link></div>
          <LogList rows={plain(log).map((r) => ({ ...r, when: dayTime(r.at) }))} showUser />
        </section>
      </div>
    </>
  );
}
