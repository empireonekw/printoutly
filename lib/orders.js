import { ApiError } from "./api.js";
import { randomId } from "./crypto.js";
import { payments } from "./payments/index.js";
import { sendTracking } from "./etsy.js";
import { sendMail } from "./mailer.js";
// Registered here because resolveItems populates it, and a webhook may be the first request after a restart.
import "../models/CatalogItem.js";
import Order from "../models/Order.js";
import { variantSku } from "./products.js";
import Product from "../models/Product.js";
import User from "../models/User.js";

const money = (c) => `$${(c / 100).toFixed(2)}`;

/** Turns {sku, quantity} lines into priced items, using only this merchant's products. */
export async function resolveItems(userId, lines) {
  const products = await Product.find({ user: userId, blocked: { $ne: true } }).populate("catalogItem");
  const variants = new Map();
  for (const p of products) {
    for (const color of p.catalogItem.colors.filter((c) => p.colors.includes(c.name))) {
      for (const size of p.catalogItem.sizes) {
        variants.set(variantSku(p, color.name, size.name), { p, color, size });
      }
    }
  }
  const items = [];
  const unknown = [];
  for (const line of lines) {
    const v = variants.get(String(line.sku || "").toUpperCase());
    if (!v) {
      unknown.push(line.sku || "(no SKU)");
      continue;
    }
    const quantity = Number(line.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
      throw new ApiError(400, "Quantity must be between 1 and 500.");
    }
    items.push({
      product: v.p._id,
      title: v.p.title,
      sku: String(line.sku).toUpperCase(),
      mockup: v.p.mockup,
      color: { name: v.color.name, hex: v.color.hex },
      size: v.size.name,
      quantity,
      unitCostCents: v.p.catalogItem.baseCents + v.size.extraCents,
      unitRetailCents: Number.isInteger(line.priceCents) && line.priceCents >= 0 ? line.priceCents : v.p.retailCents,
      ship: v.p.catalogItem.shippingCents,
    });
  }
  return { items, unknown };
}

/** Creates the order, then runs billing step 1. Safe to call twice with the same external id. */
export async function createOrder({ user, store = null, externalOrderId, customer, lines, number, etsyReceiptId }) {
  const key = { user: user._id, store: store?._id ?? null, externalOrderId };
  let order = await Order.findOne(key);
  let duplicate = Boolean(order);

  if (!order) {
    const { items, unknown } = await resolveItems(user._id, lines);
    // Other sellers' or non-Printoutly lines are normal in a store order; ignore them unless nothing is left.
    if (!items.length) {
      throw new ApiError(422, `No Printoutly products in this order. Unknown SKU: ${unknown.slice(0, 5).join(", ") || "none given"}`);
    }
    const sum = (f) => items.reduce((n, i) => n + f(i), 0);
    const units = sum((i) => i.quantity);
    // First unit ships at the highest rate in the order, each extra adds $1.50.
    const shippingCents = Math.max(...items.map((i) => i.ship)) + (units - 1) * 150;
    try {
      order = await Order.create({
        ...key,
        storeName: store?.name ?? "Manual order",
        platform: store?.platform ?? "manual",
        number: number || `PO-${randomId(3).toUpperCase()}`,
        etsyReceiptId,
        customer,
        items,
        shippingCents,
        costCents: sum((i) => i.unitCostCents * i.quantity) + shippingCents,
        retailCents: sum((i) => i.unitRetailCents * i.quantity),
        timeline: [{ text: store ? `Order received from ${store.name}` : "Order created by hand" }],
      });
    } catch (err) {
      if (err.code !== 11000) throw err;
      order = await Order.findOne(key);
      duplicate = true;
    }
  }

  if (order.status === "awaiting_payment") {
    try {
      order = await authorizeOrder(order);
      // Never print unattended for a parcel with nowhere to go.
      if (store?.autoProduce && order.customer?.address) order = await captureOrder(order);
    } catch (err) {
      if (err.code !== "insufficient_funds") throw err;
      if (!duplicate) {
        await sendMail({
          to: user.email,
          subject: `Order ${order.number} is waiting for funds`,
          text: `Add ${money(order.costCents)} to your wallet and we will pick it up automatically.`,
        });
      }
    }
  }
  return { order, duplicate };
}

async function move(order, from, to, set, text) {
  return Order.findOneAndUpdate(
    { _id: order._id, status: { $in: from } },
    { $set: { status: to, ...set }, $push: { timeline: { at: new Date(), text } } },
    { returnDocument: "after" }
  );
}

/** Billing step 1: reserve the production cost. */
export async function authorizeOrder(order) {
  if (order.status !== "awaiting_payment") throw new ApiError(409, "This order is already paid for or cancelled.");
  const userId = String(order.user);
  const orderId = String(order._id);
  await payments.authorize({
    userId,
    orderId,
    amountCents: order.costCents,
    memo: `Order ${order.number}`,
    idempotencyKey: `order:${orderId}:authorize`,
  });
  const next = await move(order, ["awaiting_payment"], "ready", { payment: "authorized" }, `${money(order.costCents)} reserved from wallet`);
  if (next) return next;
  const current = await Order.findById(order._id);
  // Cancelled while we were reserving: give the money straight back.
  if (current?.status === "cancelled") await payments.voidOrder({ userId, orderId, idempotencyKey: `order:${orderId}:void` });
  return current;
}

/** Billing step 2: charge the reserved amount and start production. */
export async function captureOrder(order) {
  if (order.status !== "ready") throw new ApiError(409, "Only orders that are ready can go to production.");
  const orderId = String(order._id);
  await payments.capture({ userId: String(order.user), orderId, idempotencyKey: `order:${orderId}:capture` });
  const next = await move(order, ["ready"], "in_production", { payment: "captured" }, `${money(order.costCents)} charged, sent to production`);
  return next ?? Order.findById(order._id);
}

export async function cancelOrder(order) {
  const next = await move(order, ["awaiting_payment", "ready", "in_production"], "cancelled", {}, "Order cancelled");
  if (!next) throw new ApiError(409, "This order can no longer be cancelled.");
  const orderId = String(order._id);
  const entry = await payments.voidOrder({ userId: String(order.user), orderId, idempotencyKey: `order:${orderId}:void` });
  if (!entry) return next;
  const refunded = entry.type === "refund";
  return Order.findByIdAndUpdate(
    order._id,
    {
      $set: { payment: refunded ? "refunded" : "released" },
      $push: { timeline: { at: new Date(), text: `${money(entry.amountCents)} ${refunded ? "refunded" : "released"} to wallet` } },
    },
    { returnDocument: "after" }
  );
}

export async function shipOrder(order, tracking) {
  const next = await move(order, ["in_production"], "shipped", { tracking }, `Shipped, tracking ${tracking}`);
  if (!next) throw new ApiError(409, "Only orders in production can be shipped.");
  const owner = await User.findById(order.user);
  if (owner) await sendMail({ to: owner.email, subject: `Order ${order.number} shipped`, text: `Tracking: ${tracking}` });
  if (!next.etsyReceiptId) return next;
  const text = await sendTracking(next, tracking);
  return Order.findByIdAndUpdate(next._id, { $push: { timeline: { at: new Date(), text } } }, { returnDocument: "after" });
}

export async function deliverOrder(order) {
  const next = await move(order, ["shipped"], "delivered", {}, "Delivered");
  if (!next) throw new ApiError(409, "Only shipped orders can be marked delivered.");
  return next;
}

/** After a top-up: reserve funds for waiting orders, oldest first, as far as the balance goes. */
export async function retryWaitingOrders(userId) {
  const waiting = await Order.find({ user: userId, status: "awaiting_payment" }).sort({ createdAt: 1 });
  let funded = 0;
  for (const order of waiting) {
    try {
      await authorizeOrder(order);
      funded++;
    } catch (err) {
      if (err.code !== "insufficient_funds") console.error("[orders] retry failed", order.number, err.message);
    }
  }
  return funded;
}
