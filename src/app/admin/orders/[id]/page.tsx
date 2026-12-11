import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { adminOrder } from "@/app/actions/admin";
import ProductThumb from "@/components/ProductThumb";
import OrderTimeline from "@/components/OrderTimeline";
import { ORDER_STATUSES, cx, fmtDate, parse, statusColor, statusLabel, usd } from "@/lib/utils";

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = await db.order.findUnique({ where: { id }, include: { store: true, seller: true, items: { include: { product: { include: { blueprint: true, provider: true } } } } } });
  if (!o) notFound();
  const a = parse<Record<string, string>>(o.address, {});
  return (
    <div>
      <Link href="/admin/orders" className="btn-ghost gap-1.5"><ArrowLeft className="h-4 w-4" />All orders</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3"><h1 className="page-title">Order {o.number}</h1><span className={cx("badge text-sm", statusColor[o.status])}>{statusLabel(o.status)}</span></div>
      <OrderTimeline status={o.status} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <div className="card divide-y divide-ink/10">{o.items.map((i) => (
            <div key={i.id} className="flex gap-4 p-4"><ProductThumb product={i.product} color={i.color} className="h-24 w-24 rounded" />
              <div className="flex-1"><p className="font-semibold">{i.product.title}</p><p className="text-sm text-ink-muted">{i.product.blueprint.title} · {i.color} / {i.size} · Qty {i.quantity}</p><p className="text-sm">Provider: <b>{i.product.provider.name}</b></p></div>
              <div className="text-right text-sm"><p>{usd(i.retailPrice)}</p><p className="text-ink-muted">cost {usd(i.cost)}</p></div></div>))}
          </div>
          <form action={adminOrder} className="card grid gap-3 p-5 md:grid-cols-4">
            <input type="hidden" name="id" value={o.id} /><input type="hidden" name="action" value="status" />
            <h3 className="font-sans font-bold md:col-span-4">Fulfillment update</h3>
            <select name="status" defaultValue={o.status} className="input">{ORDER_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
            <select name="carrier" defaultValue={o.carrier ?? "USPS"} className="input">{["USPS", "UPS", "FedEx", "DHL"].map((c) => <option key={c}>{c}</option>)}</select>
            <input name="tracking" defaultValue={o.tracking ?? ""} placeholder="Tracking number" className="input" />
            <button className="btn-primary">Update</button>
          </form>
          <div className="flex gap-2">
            <form action={adminOrder}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="action" value="production" /><button className="btn-outline">Charge &amp; send to production</button></form>
            <form action={adminOrder}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="action" value="cancel" /><button className="btn-outline text-red-600">Cancel &amp; refund</button></form>
          </div>
        </div>
        <div className="space-y-4 text-sm">
          <div className="card p-5"><p className="font-bold">Seller</p><p>{o.seller.name} · {o.seller.email}</p><p className="text-ink-muted">Store: {o.store.name} ({o.store.channel})</p></div>
          <div className="card p-5"><p className="font-bold">Ship to</p><p>{o.customerName} · {o.customerEmail}<br />{a.line1}<br />{a.city}, {a.state} {a.zip} {a.country}</p></div>
          <div className="card space-y-1 p-5"><p className="flex justify-between"><span>Retail</span><span>{usd(o.retailTotal)}</span></p><p className="flex justify-between"><span>Production</span><span>{usd(o.productionCost)}</span></p><p className="flex justify-between"><span>Shipping</span><span>{usd(o.shippingCost)}</span></p><p className="text-ink-muted">Created {fmtDate(o.createdAt)}{o.sentToProductionAt && ` · sent ${fmtDate(o.sentToProductionAt)}`}</p></div>
        </div>
      </div>
    </div>
  );
}
