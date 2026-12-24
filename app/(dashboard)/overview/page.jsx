import Link from "next/link";
import { redirect } from "next/navigation";
import SalesChart from "@/components/dashboard/SalesChart";
import { Badge, Icon, PageHeader } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { day, money, ORDER_STATUS } from "@/lib/format";
import { payments } from "@/lib/payments";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Store from "@/models/Store";

export const metadata = { title: "Overview" };
const DAY = 86_400_000;

export default async function Overview() {
  const user = await requirePageUser();
  if (user.role === "admin") redirect("/orders");
  const owner = { user: user._id };
  const now = Date.now();
  const [recent, latest, waiting, ready, products, stores, balance] = await Promise.all([
    Order.find({ ...owner, status: { $ne: "cancelled" }, createdAt: { $gte: new Date(now - 30 * DAY) } }).select("retailCents costCents createdAt").lean(),
    Order.find(owner).sort({ createdAt: -1 }).limit(6).lean(),
    Order.countDocuments({ ...owner, status: "awaiting_payment" }),
    Order.countDocuments({ ...owner, status: "ready" }),
    Product.countDocuments({ ...owner, archived: false }),
    Store.countDocuments(owner),
    payments.getBalance(String(user._id)),
  ]);
  const sales = recent.reduce((n, o) => n + o.retailCents, 0);
  const profit = sales - recent.reduce((n, o) => n + o.costCents, 0);
  const days = Array.from({ length: 14 }, (_, i) => ({ label: day(now - (13 - i) * DAY), cents: 0, orders: 0 }));
  for (const o of recent) {
    const slot = days.find((d) => d.label === day(o.createdAt));
    if (slot) { slot.cents += o.retailCents; slot.orders++; }
  }
  const setup = [
    [products > 0, "Design your first product", "/products/new"],
    [stores > 0, "Connect a store", "/stores"],
    [balance.available + balance.held > 0 || latest.length > 0, "Add funds to your wallet", "/billing"],
    [latest.length > 0, "Receive your first order", stores ? "/stores" : "/orders"],
  ];
  const left = setup.filter(([done]) => !done).length;

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`}>
        <Link href="/products/new" className="btn btn-primary"><Icon name="plus" />New product</Link>
      </PageHeader>

      {left > 0 && (
        <section className="mb-6 rounded-tile bg-[#cfe0f5] p-6">
          <h2 className="text-xl">{left === 4 ? "Four steps to your first sale" : `${left} ${left === 1 ? "step" : "steps"} left to finish setup`}</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {setup.map(([done, label, href]) => (
              <li key={label}>
                {done ? (
                  <span className="flex min-h-12 items-center gap-3 px-4 text-soft line-through"><Icon name="check" />{label}</span>
                ) : (
                  <Link href={href} className="flex min-h-12 items-center justify-between rounded-ctl bg-white px-4 font-semibold hover:bg-ink hover:text-white">{label}<Icon name="arrow" /></Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {waiting > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-tile bg-tomato-tint p-5">
          <p><b>{waiting} {waiting === 1 ? "order needs" : "orders need"} funds.</b> Top up and we will pick {waiting === 1 ? "it" : "them"} up automatically.</p>
          <Link href="/billing" className="btn btn-ink">Add funds</Link>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="panel p-6">
          <div className="mb-7 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl">Sales, last 14 days</h2>
            <p className="num text-soft">{money(days.reduce((n, d) => n + d.cents, 0))} in total</p>
          </div>
          <SalesChart days={days} />
        </section>
        <dl className="num grid content-start gap-px overflow-hidden rounded-tile border border-line bg-line sm:grid-cols-3 xl:grid-cols-1 xl:content-stretch">
          {[["Sales, 30 days", money(sales)], ["Your profit, 30 days", money(profit)], ["Ready to produce", ready]].map(([k, v]) => (
            <div key={k} className="bg-white p-5"><dt className="text-soft">{k}</dt><dd className="mt-1 text-3xl font-bold tracking-tight">{v}</dd></div>
          ))}
        </dl>
      </div>

      {latest.length > 0 && (
        <section className="panel mt-6 p-6">
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl">Latest orders</h2><Link href="/orders" className="link">All orders</Link></div>
          <ul className="divide-y divide-line">
            {latest.map((o) => (
              <li key={String(o._id)}>
                <Link href={`/orders?id=${o._id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-3 hover:bg-mist sm:grid-cols-[110px_1fr_160px_90px]">
                  <b>{o.number}</b>
                  <span className="order-3 truncate text-soft sm:order-none">{o.customer.name}, {o.items[0]?.title}{o.items.length > 1 && ` and ${o.items.length - 1} more`}</span>
                  <span className="justify-self-end sm:justify-self-start"><Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge></span>
                  <span className="num order-4 text-right sm:order-none">{money(o.retailCents)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
