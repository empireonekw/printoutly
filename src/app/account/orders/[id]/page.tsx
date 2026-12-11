import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import ProductThumb from "@/components/ProductThumb";
import OrderTimeline from "@/components/OrderTimeline";
import { parse, usd } from "@/lib/utils";
export default async function CustomerOrder({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const o = await db.order.findFirst({ where: { id, OR: [{ customerId: user.id }, { customerEmail: user.email }] }, include: { store: true, items: { include: { product: { include: { blueprint: true } } } } } });
  if (!o) notFound();
  const a = parse<Record<string, string>>(o.address, {});
  return (
    <div>
      <Link href="/account" className="btn-ghost gap-1.5"><ArrowLeft className="h-4 w-4" />My orders</Link>
      <h1 className="page-title mt-3">Order {o.number}</h1>
      <p className="text-ink-soft">from {o.store.name}</p>
      <OrderTimeline status={o.status} />
      {o.tracking && <p className="mt-4 rounded-md bg-surface p-4 text-sm">Tracking: <b>{o.carrier} {o.tracking}</b></p>}
      <div className="mt-6 grid gap-6 md:grid-cols-[1.5fr_1fr]">
        <div className="card divide-y divide-ink/10">{o.items.map((i) => <div key={i.id} className="flex gap-4 p-4"><ProductThumb product={i.product} color={i.color} className="h-20 w-20 rounded" /><div className="flex-1"><p className="font-semibold">{i.product.title}</p><p className="text-sm text-ink-muted">{i.color} / {i.size} · Qty {i.quantity}</p></div><p>{usd(i.retailPrice * i.quantity)}</p></div>)}</div>
        <div className="card space-y-1 p-5 text-sm"><p className="font-bold">Ship to</p><p>{o.customerName}<br />{a.line1}<br />{a.city}, {a.state} {a.zip}</p>
          <p className="flex justify-between border-t border-ink/10 pt-3"><span>Subtotal</span><span>{usd(o.retailTotal)}</span></p><p className="flex justify-between"><span>Shipping</span><span>{usd(o.shippingCost)}</span></p><p className="flex justify-between font-bold"><span>Total</span><span>{usd(o.retailTotal + o.shippingCost)}</span></p></div>
      </div>
    </div>
  );
}
