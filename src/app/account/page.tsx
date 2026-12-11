import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cx, fmtDate, statusColor, statusLabel, usd } from "@/lib/utils";
export const metadata = { title: "My orders" };
export default async function MyOrders() {
  const user = await requireUser();
  const orders = await db.order.findMany({ where: { OR: [{ customerId: user.id }, { customerEmail: user.email }] }, include: { store: true, items: true }, orderBy: { createdAt: "desc" } });
  return (
    <div>
      <h1 className="page-title">Hi {user.name.split(" ")[0]}</h1>
      <p className="mt-1 text-ink-soft">Track your orders from Printoutly stores.</p>
      <div className="card mt-6 overflow-x-auto">
        <table className="tbl"><thead><tr><th>Order</th><th>Store</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>{orders.map((o) => <tr key={o.id}><td><Link href={`/account/orders/${o.id}`} className="font-semibold underline">{o.number}</Link></td><td>{o.store.channel === "POPUP" ? <Link href={`/shop/${o.store.slug}`} className="underline">{o.store.name}</Link> : o.store.name}</td><td>{fmtDate(o.createdAt)}</td><td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td><td>{usd(o.retailTotal + o.shippingCost)}</td><td><span className={cx("badge", statusColor[o.status])}>{statusLabel(o.status)}</span></td></tr>)}
            {!orders.length && <tr><td colSpan={6} className="py-14 text-center text-ink-muted">No orders yet. <Link href="/shop/good-vibes" className="underline">Visit a store</Link></td></tr>}</tbody></table>
      </div>
    </div>
  );
}
