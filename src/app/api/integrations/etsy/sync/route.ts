import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fetchReceipts } from "@/lib/etsy";
import { shippingFor } from "@/lib/orders";

/** Imports paid Etsy receipts as orders for products that were published from Printoutly. */
export async function POST(req: Request) {
  const user = await getUser();
  const url = new URL(req.url);
  if (!user) return NextResponse.redirect(new URL("/login", url), 303);
  const stores = await db.store.findMany({ where: { userId: user.id, channel: "ETSY", connected: true } });
  let imported = 0;
  for (const store of stores) {
    try {
      const { results } = await fetchReceipts(store);
      for (const r of results) {
        const number = `#ETSY-${r.receipt_id}`;
        if (await db.order.findUnique({ where: { number } })) continue;
        const items = [];
        for (const t of r.transactions) {
          const product = await db.product.findFirst({ where: { storeId: store.id, externalId: String(t.listing_id) }, include: { blueprint: { include: { offers: true } } } });
          if (!product) continue;
          const offer = product.blueprint.offers.find((o) => o.providerId === product.providerId)!;
          items.push({ product, offer, qty: t.quantity, price: Math.round((t.price.amount / t.price.divisor) * 100) });
        }
        if (!items.length) continue;
        await db.order.create({ data: {
          number, storeId: store.id, sellerId: user.id, source: "ETSY", customerName: r.name, customerEmail: r.buyer_email || "",
          address: JSON.stringify({ line1: r.first_line, city: r.city, state: r.state, zip: r.zip, country: r.country_iso }),
          retailTotal: items.reduce((s, i) => s + i.price * i.qty, 0), productionCost: items.reduce((s, i) => s + i.offer.price * i.qty, 0),
          shippingCost: shippingFor(items.map((i) => ({ shipping: i.offer.shipping, quantity: i.qty }))),
          items: { create: items.map((i) => ({ productId: i.product.id, color: JSON.parse(i.product.colors)[0] ?? "", size: JSON.parse(i.product.sizes)[0] ?? "", quantity: i.qty, retailPrice: i.price, cost: i.offer.price })) },
        } });
        imported++;
      }
    } catch { /* skip store on API error */ }
  }
  return NextResponse.redirect(new URL(`/app/orders?synced=${imported}`, url), 303);
}
