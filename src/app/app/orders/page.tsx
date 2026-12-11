import { Percent, Shirt } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser, activeStore } from "@/lib/auth";
import { orderAction } from "@/app/actions/seller";
import { cx, fmtDate, parse, statusColor, statusLabel, usd } from "@/lib/utils";

export const metadata = { title: "Orders" };
const CHIPS = [["All", ""], ["On hold", "ON_HOLD"], ["Payment not received", "PAYMENT_NOT_RECEIVED"], ["In production", "IN_PRODUCTION"], ["Ready to ship", "READY_TO_SHIP"], ["On the way", "SHIPPED"], ["Delivered", "DELIVERED"], ["Canceled", "CANCELED"]];

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const { store } = await activeStore(user.id);
  const sp = await searchParams;
  const status = sp.status ?? "";
  const where: Record<string, unknown> = { sellerId: user.id, storeId: store?.id };
  if (status) where.status = status;
  if (sp.q) where.OR = [{ number: { contains: sp.q } }, { customerName: { contains: sp.q } }, { items: { some: { product: { title: { contains: sp.q } } } } }];
  const orders = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, include: { items: { include: { product: true } } } });
  const s = parse<Record<string, string | boolean>>(store?.settings, {});
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="page-title mr-auto">Orders</h1>
        {store?.channel === "ETSY" && store.connected && <form action="/api/integrations/etsy/sync" method="post"><button className="btn-outline">⟳ Sync Etsy orders</button></form>}
        <Link href="/app/orders/new" className="btn-mint">Create order</Link>
      </div>
      {sp.synced && <p className="mt-4 rounded-md bg-mint-light px-4 py-3 text-sm">Imported {sp.synced} new orders from Etsy.</p>}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-6 rounded-lg bg-sky p-6">
        <div><h2 className="text-xl font-black">Buy more, save more with bulk discounts!</h2><p className="mt-1 text-sm">Order samples or stock up. Get up to 46% discount on each item when ordering in bulk.</p><Link href="/app/orders/new?sample=1" className="btn mt-4 bg-surface">Order a sample</Link></div>
        <div className="flex gap-3">{[<Percent key="a" className="h-8 w-8" />, "50%", <Shirt key="c" className="h-8 w-8" />].map((t, i) => <div key={i} className="grid h-20 w-20 place-items-center rounded-lg border-2 border-ink bg-surface font-black">{t}</div>)}</div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md bg-cream-dark/60 px-4 py-3 text-sm">
        <span>Routing: <b className="underline">{s.routing ? "Enabled" : "Disabled"}</b></span>
        <span>Approval: <b className="underline">{s.orderApproval === "MANUAL" ? "Manual" : "Automatic"}</b></span>
        <span>Tracking notifications: <b className="underline">{s.tracking === "MANUAL" ? "Manual" : "Automatic"}</b></span>
        <Link href="/app/settings?tab=orders" className="ml-auto font-semibold underline">Go to settings</Link>
      </div>
      <form className="mt-5"><input type="hidden" name="status" value={status} /><input name="q" defaultValue={sp.q} placeholder="Search by order number, customer, or product name" className="input bg-cream-dark/50" /></form>
      <div className="mt-4 flex flex-wrap gap-2">{CHIPS.map(([l, v]) => <Link key={l} href={`?status=${v}`} className={status === v ? "chip-active" : "chip"}>{l}</Link>)}</div>
      <div className="card mt-5 overflow-x-auto">
        <table className="tbl">
          <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th>Total cost</th><th>Retail</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/app/orders/${o.id}`} className="font-semibold underline">{o.number}</Link><p className="text-xs text-ink-muted">{o.source}</p></td>
                <td>{fmtDate(o.createdAt)}</td>
                <td>{o.customerName}</td>
                <td className="max-w-56 truncate">{o.items.map((i) => `${i.quantity}× ${i.product.title}`).join(", ")}</td>
                <td>{usd(o.productionCost + o.shippingCost)}</td>
                <td>{usd(o.retailTotal)}</td>
                <td><span className={cx("badge", statusColor[o.status])}>{statusLabel(o.status)}</span>{o.tracking && <p className="mt-1 text-xs text-ink-muted">{o.carrier} {o.tracking}</p>}</td>
                <td>{["ON_HOLD", "PAYMENT_NOT_RECEIVED"].includes(o.status) && <form action={orderAction}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="action" value="approve" /><button className="btn-primary btn-sm">Send to production</button></form>}</td>
              </tr>
            ))}
            {!orders.length && <tr><td colSpan={8} className="py-16 text-center text-ink-muted">No orders yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
