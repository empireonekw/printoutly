import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { orderAction } from "@/app/actions/seller";
import ProductThumb from "@/components/ProductThumb";
import OrderTimeline from "@/components/OrderTimeline";
import { cx, fmtDate, parse, statusColor, statusLabel, usd } from "@/lib/utils";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const { id } = await params;
  const o = await db.order.findFirst({ where: { id, sellerId: user.id }, include: { store: true, items: { include: { product: { include: { blueprint: true, provider: true } } } } } });
  if (!o) notFound();
  const addr = parse<Record<string, string>>(o.address, {});
  const profit = o.retailTotal - o.productionCost - o.shippingCost;
  return (
    <div>
      <Link href="/app/orders" className="btn-ghost gap-1.5"><ArrowLeft className="h-4 w-4" />Orders</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="page-title">Order {o.number}</h1>
        <span className={cx("badge text-sm", statusColor[o.status])}>{statusLabel(o.status)}</span>
        <div className="ml-auto flex gap-2">
          {["ON_HOLD", "PAYMENT_NOT_RECEIVED"].includes(o.status) && <form action={orderAction}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="action" value="approve" /><button className="btn-mint">Send to production</button></form>}
          {!["SHIPPED", "DELIVERED", "CANCELED"].includes(o.status) && <form action={orderAction}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="action" value="cancel" /><button className="btn-outline">Cancel order</button></form>}
        </div>
      </div>
      {o.status === "PAYMENT_NOT_RECEIVED" && <p className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">Your wallet balance is too low to pay for production. <Link href="/app/wallet" className="font-semibold underline">Top up your wallet</Link> and the order will be sent automatically.</p>}
      <OrderTimeline status={o.status} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="card divide-y divide-ink/10">
          {o.items.map((i) => (
            <div key={i.id} className="flex gap-4 p-4">
              <ProductThumb product={i.product} color={i.color} className="h-24 w-24 flex-none rounded" />
              <div className="flex-1"><p className="font-semibold">{i.product.title}</p><p className="text-sm text-ink-muted">{i.color} / {i.size} · {i.product.provider.name}</p><p className="mt-1 text-sm">Qty {i.quantity}</p></div>
              <div className="text-right text-sm"><p>Retail {usd(i.retailPrice)}</p><p className="text-ink-muted">Cost {usd(i.cost)}</p></div>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <div className="card p-5 text-sm"><h3 className="mb-2 font-sans font-bold">Customer</h3><p>{o.customerName}</p><p className="text-ink-muted">{o.customerEmail}</p><p className="mt-2">{addr.line1}<br />{addr.city}, {addr.state} {addr.zip}<br />{addr.country}</p></div>
          <div className="card space-y-1 p-5 text-sm">
            <h3 className="mb-2 font-sans font-bold">Summary</h3>
            <p className="flex justify-between"><span>Retail total</span><span>{usd(o.retailTotal)}</span></p>
            <p className="flex justify-between"><span>Production</span><span>−{usd(o.productionCost)}</span></p>
            <p className="flex justify-between"><span>Shipping</span><span>−{usd(o.shippingCost)}</span></p>
            <p className="flex justify-between border-t border-ink/10 pt-2 font-bold"><span>Your profit</span><span className={profit < 0 ? "text-red-600" : "text-emerald-700"}>{usd(profit)}</span></p>
          </div>
          <div className="card p-5 text-sm"><h3 className="mb-2 font-sans font-bold">Details</h3><p>Store: {o.store.name}</p><p>Source: {o.source}</p><p>Created: {fmtDate(o.createdAt)}</p>{o.tracking && <p>Tracking: {o.carrier} {o.tracking}</p>}</div>
        </div>
      </div>
    </div>
  );
}
