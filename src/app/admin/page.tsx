import Link from "next/link";
import { db } from "@/lib/db";
import BarChart from "@/components/BarChart";
import { cx, fmtDate, statusColor, statusLabel, usd } from "@/lib/utils";

export const metadata = { title: "Admin" };
export default async function AdminHome() {
  const [users, sellers, customers, products, published, orders, blueprints, recent] = await Promise.all([
    db.user.count(), db.user.count({ where: { role: "SELLER" } }), db.user.count({ where: { role: "CUSTOMER" } }),
    db.product.count(), db.product.count({ where: { status: "PUBLISHED" } }),
    db.order.findMany({ where: { status: { not: "CANCELED" } } }), db.blueprint.count(),
    db.order.findMany({ take: 8, orderBy: { createdAt: "desc" }, include: { store: true } }),
  ]);
  const gmv = orders.reduce((s, o) => s + o.retailTotal, 0);
  const production = orders.filter((o) => o.sentToProductionAt).reduce((s, o) => s + o.productionCost + o.shippingCost, 0);
  const pending = orders.filter((o) => ["ON_HOLD", "PAYMENT_NOT_RECEIVED"].includes(o.status)).length;
  const inProd = orders.filter((o) => ["IN_PRODUCTION", "READY_TO_SHIP"].includes(o.status)).length;
  const days = [...Array(14)].map((_, i) => new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10));
  const series = days.map((d) => ({ label: d.slice(5), value: orders.filter((o) => o.createdAt.toISOString().slice(0, 10) === d).length }));
  return (
    <div>
      <h1 className="page-title">Platform overview</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[["Gross merchandise value", usd(gmv)], ["Production revenue", usd(production)], ["Orders", String(orders.length)], ["Needs attention", String(pending)],
          ["Users", `${users} (${sellers} sellers · ${customers} customers)`], ["Seller products", `${products} (${published} live)`], ["Catalog products", String(blueprints)], ["In production", String(inProd)]].map(([l, v]) => (
          <div key={l} className="card p-5"><p className="text-sm text-ink-muted">{l}</p><p className="mt-1 text-2xl font-black">{v}</p></div>
        ))}
      </div>
      <div className="card mt-6 p-6"><h2 className="font-sans font-bold">Orders per day</h2><BarChart data={series} /></div>
      <div className="card mt-6 overflow-x-auto">
        <div className="flex items-center justify-between p-5"><h2 className="font-sans font-bold">Recent orders</h2><Link href="/admin/orders" className="text-sm underline">View all</Link></div>
        <table className="tbl"><thead><tr><th>Order</th><th>Store</th><th>Customer</th><th>Date</th><th>Retail</th><th>Status</th></tr></thead>
          <tbody>{recent.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="font-semibold underline">{o.number}</Link></td><td>{o.store.name}</td><td>{o.customerName}</td><td>{fmtDate(o.createdAt)}</td><td>{usd(o.retailTotal)}</td><td><span className={cx("badge", statusColor[o.status])}>{statusLabel(o.status)}</span></td></tr>)}</tbody></table>
      </div>
    </div>
  );
}
