import Link from "next/link";
import { db } from "@/lib/db";
import { ORDER_STATUSES, cx, fmtDate, statusColor, statusLabel, usd } from "@/lib/utils";
export const metadata = { title: "Orders" };
export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const orders = await db.order.findMany({
    where: { ...(sp.status ? { status: sp.status } : {}), ...(sp.q ? { OR: [{ number: { contains: sp.q } }, { customerName: { contains: sp.q } }, { customerEmail: { contains: sp.q } }] } : {}) },
    include: { store: true, seller: true, items: true }, orderBy: { createdAt: "desc" },
  });
  return (
    <div>
      <h1 className="page-title">All orders</h1>
      <form className="mt-5 flex flex-wrap gap-3"><input name="q" defaultValue={sp.q} placeholder="Order #, customer name or email" className="input max-w-sm" />
        <select name="status" defaultValue={sp.status ?? ""} className="input max-w-56"><option value="">All statuses</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select><button className="btn-outline">Filter</button></form>
      <div className="card mt-5 overflow-x-auto">
        <table className="tbl"><thead><tr><th>Order</th><th>Seller / store</th><th>Customer</th><th>Date</th><th>Items</th><th>Retail</th><th>Production</th><th>Status</th></tr></thead>
          <tbody>{orders.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="font-semibold underline">{o.number}</Link><p className="text-xs text-ink-muted">{o.source}</p></td><td>{o.seller.name}<p className="text-xs text-ink-muted">{o.store.name}</p></td><td>{o.customerName}</td><td>{fmtDate(o.createdAt)}</td><td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td><td>{usd(o.retailTotal)}</td><td>{usd(o.productionCost + o.shippingCost)}</td><td><span className={cx("badge", statusColor[o.status])}>{statusLabel(o.status)}</span></td></tr>)}
            {!orders.length && <tr><td colSpan={8} className="py-12 text-center text-ink-muted">No orders.</td></tr>}</tbody></table>
      </div>
    </div>
  );
}
