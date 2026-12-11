import { db } from "./db";

/** Charge the seller's wallet for production + shipping and move the order into production. */
export async function sendToProduction(orderId: string) {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId } });
  if (!["ON_HOLD", "PAYMENT_NOT_RECEIVED"].includes(order.status)) return order;
  const charge = order.productionCost + order.shippingCost;
  const seller = await db.user.findUniqueOrThrow({ where: { id: order.sellerId } });
  if (seller.walletBalance < charge) {
    return db.order.update({ where: { id: orderId }, data: { status: "PAYMENT_NOT_RECEIVED" } });
  }
  const [, , updated] = await db.$transaction([
    db.user.update({ where: { id: seller.id }, data: { walletBalance: { decrement: charge } } }),
    db.transaction.create({ data: { userId: seller.id, type: "CHARGE", amount: -charge, description: `Production charge for order ${order.number}` } }),
    db.order.update({ where: { id: orderId }, data: { status: "IN_PRODUCTION", sentToProductionAt: new Date() } }),
  ]);
  return updated;
}

export async function cancelOrder(orderId: string) {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId } });
  if (["SHIPPED", "DELIVERED", "CANCELED"].includes(order.status)) return order;
  const refund = order.sentToProductionAt ? order.productionCost + order.shippingCost : 0;
  const ops = [db.order.update({ where: { id: orderId }, data: { status: "CANCELED" } })];
  if (refund > 0) {
    ops.push(db.user.update({ where: { id: order.sellerId }, data: { walletBalance: { increment: refund } } }) as never);
    ops.push(db.transaction.create({ data: { userId: order.sellerId, type: "REFUND", amount: refund, description: `Refund for canceled order ${order.number}` } }) as never);
  }
  await db.$transaction(ops);
}

export async function nextOrderNumber() {
  let n = 10481 + (await db.order.count());
  while (await db.order.findUnique({ where: { number: `#${n}` } })) n++;
  return `#${n}`;
}

/** Cheapest shipping across items: first item full, others half (simplified). */
export function shippingFor(items: { shipping: number; quantity: number }[]) {
  if (!items.length) return 0;
  const sorted = [...items].sort((a, b) => b.shipping - a.shipping);
  let total = 0, first = true;
  for (const it of sorted) for (let i = 0; i < it.quantity; i++) { total += first ? it.shipping : Math.round(it.shipping / 2); first = false; }
  return total;
}
