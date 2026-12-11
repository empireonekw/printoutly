"use server";
import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { nextOrderNumber, sendToProduction, shippingFor } from "@/lib/orders";
import { parse } from "@/lib/utils";

export type CartLine = { productId: string; color: string; size: string; quantity: number };

export async function quote(storeSlug: string, lines: CartLine[]) {
  const store = await db.store.findUnique({ where: { slug: storeSlug } });
  if (!store) return { items: [], subtotal: 0, shipping: 0 };
  const ids = [...new Set(lines.map((l) => l.productId))];
  const products = await db.product.findMany({ where: { id: { in: ids }, storeId: store.id, status: "PUBLISHED" }, include: { blueprint: { include: { offers: true } } } });
  const items = lines.flatMap((l) => {
    const p = products.find((x) => x.id === l.productId);
    if (!p || !parse<string[]>(p.colors, []).includes(l.color) || !parse<string[]>(p.sizes, []).includes(l.size)) return [];
    const offer = p.blueprint.offers.find((o) => o.providerId === p.providerId)!;
    return [{ ...l, quantity: Math.min(20, Math.max(1, Math.floor(l.quantity))), product: p, offer }];
  });
  const subtotal = items.reduce((s, i) => s + i.product.retailPrice * i.quantity, 0);
  const shipping = shippingFor(items.map((i) => ({ shipping: i.offer.shipping, quantity: i.quantity })));
  return { items, subtotal, shipping, store };
}

export async function placeOrder(storeSlug: string, lines: CartLine[], customer: { name: string; email: string; line1: string; city: string; state: string; zip: string; country: string }) {
  const q = await quote(storeSlug, lines);
  if (!q.items.length || !q.store) return { error: "Your cart is empty." };
  if (!customer.name || !/^\S+@\S+\.\S+$/.test(customer.email) || !customer.line1 || !customer.city || !customer.zip) return { error: "Please fill in your shipping details." };
  const user = await getUser();
  const order = await db.order.create({
    data: {
      number: await nextOrderNumber(), storeId: q.store.id, sellerId: q.store.userId, customerId: user?.role === "CUSTOMER" ? user.id : null,
      customerName: customer.name, customerEmail: customer.email, source: "POPUP",
      address: JSON.stringify({ line1: customer.line1, city: customer.city, state: customer.state, zip: customer.zip, country: customer.country || "US" }),
      retailTotal: q.subtotal, productionCost: q.items.reduce((s, i) => s + i.offer.price * i.quantity, 0), shippingCost: q.shipping,
      items: { create: q.items.map((i) => ({ productId: i.productId, color: i.color, size: i.size, quantity: i.quantity, retailPrice: i.product.retailPrice, cost: i.offer.price })) },
    },
  });
  if (parse<{ orderApproval?: string }>(q.store.settings, {}).orderApproval !== "MANUAL") await sendToProduction(order.id);
  return { number: order.number, id: order.id };
}

/** Client-safe cart quote (plain JSON) used by the cart page. */
export async function quoteCart(storeSlug: string, lines: CartLine[]) {
  const q = await quote(storeSlug, lines);
  return {
    subtotal: q.subtotal, shipping: q.shipping,
    items: q.items.map((i) => ({
      productId: i.productId, color: i.color, size: i.size, quantity: i.quantity, title: i.product.title, price: i.product.retailPrice,
      hex: parse<{ name: string; hex: string }[]>(i.product.blueprint.colors, []).find((c) => c.name === i.color)?.hex ?? "#fff",
      mockupType: i.product.blueprint.mockupType, design: parse<Record<string, never[]>>(i.product.design, {}),
    })),
  };
}
