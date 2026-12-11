"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser, activeStore } from "@/lib/auth";
import { sendToProduction, cancelOrder, nextOrderNumber, shippingFor } from "@/lib/orders";
import { parse, slugify } from "@/lib/utils";
import { publishToEtsy } from "@/lib/etsy";

const seller = () => requireUser(["SELLER", "ADMIN"]);

export async function switchStore(fd: FormData) {
  const user = await seller();
  const id = String(fd.get("storeId"));
  const store = await db.store.findFirst({ where: { id, userId: user.id } });
  if (store) (await cookies()).set("po_store", store.id, { path: "/" });
  redirect(String(fd.get("back") || "/app/dashboard"));
}

export async function createStore(fd: FormData) {
  const user = await seller();
  const name = String(fd.get("name") || "").trim() || "New Store";
  // Marketplace channels (Etsy, Shopify, WooCommerce) are created by their login/allow callbacks, never empty.
  const channel = fd.get("channel") === "MANUAL" ? "MANUAL" : "POPUP";
  let slug = slugify(name) || "store";
  if (await db.store.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
  const store = await db.store.create({ data: { userId: user.id, name, slug, channel, connected: true } });
  (await cookies()).set("po_store", store.id, { path: "/" });
  redirect("/app/stores");
}

export async function deleteStore(fd: FormData) {
  const user = await seller();
  const id = String(fd.get("id"));
  const count = await db.store.count({ where: { userId: user.id } });
  if (count <= 1) return;
  await db.store.deleteMany({ where: { id, userId: user.id } });
  (await cookies()).delete("po_store");
  revalidatePath("/app/stores");
}

export async function disconnectStore(fd: FormData) {
  const user = await seller();
  await db.store.updateMany({ where: { id: String(fd.get("id")), userId: user.id }, data: { connected: false, accessToken: null, refreshToken: null } });
  revalidatePath("/app/stores");
}

export async function saveStoreSettings(fd: FormData) {
  const user = await seller();
  const id = String(fd.get("storeId"));
  const store = await db.store.findFirstOrThrow({ where: { id, userId: user.id } });
  const s = parse<Record<string, unknown>>(store.settings, {});
  const section = String(fd.get("section"));
  const data: { name?: string; settings?: string } = {};
  if (section === "name") {
    data.name = String(fd.get("name") || store.name);
    s.gpsr = String(fd.get("gpsr") || "EU");
  } else if (section === "shipFrom") {
    s.shipFrom = Object.fromEntries(["name", "address", "city", "state", "zip", "country"].map((k) => [k, String(fd.get(k) || "")]));
  } else if (section === "orders") {
    s.orderApproval = String(fd.get("orderApproval") || "AUTOMATIC");
    s.tracking = String(fd.get("tracking") || "AUTOMATIC");
    s.routing = fd.get("routing") === "on";
  } else if (section === "branding") {
    s.branding = { color: String(fd.get("color") || "#1d2b22"), tagline: String(fd.get("tagline") || ""), insert: fd.get("insert") === "on" };
  } else if (section === "gift") {
    s.giftMessages = fd.get("giftMessages") === "on";
    s.giftMessage = String(fd.get("giftMessage") || "");
  }
  data.settings = JSON.stringify(s);
  await db.store.update({ where: { id: store.id }, data });
  revalidatePath("/app/settings");
}

/** Called from the editor (client) with a JSON payload. */
export async function saveDesign(payload: {
  productId?: string; blueprintId: string; providerId: string; design: string; colors: string[]; sizes: string[]; title?: string;
}) {
  const user = await seller();
  const { store } = await activeStore(user.id);
  if (!store) throw new Error("Create a store first");
  if (!payload.colors.length || !payload.sizes.length) throw new Error("Pick at least one color and size");
  const bp = await db.blueprint.findUniqueOrThrow({ where: { id: payload.blueprintId }, include: { offers: true } });
  const offer = bp.offers.find((o) => o.providerId === payload.providerId) ?? bp.offers[0];
  const data = { design: payload.design, colors: JSON.stringify(payload.colors), sizes: JSON.stringify(payload.sizes), providerId: offer.providerId };
  let id = payload.productId;
  if (id) {
    await db.product.updateMany({ where: { id, userId: user.id }, data });
  } else {
    const p = await db.product.create({
      data: { ...data, userId: user.id, storeId: store.id, blueprintId: bp.id, title: payload.title || bp.title,
        description: bp.description, retailPrice: Math.round(offer.price * 1.6 / 100) * 100 + 99 },
    });
    id = p.id;
  }
  return { id };
}

export async function publishProductDetails(fd: FormData) {
  fd.set("intent", "publish");
  return updateProductDetails(fd);
}

export async function updateProductDetails(fd: FormData) {
  const user = await seller();
  const id = String(fd.get("id"));
  const price = Math.round(parseFloat(String(fd.get("price") || "0")) * 100);
  await db.product.updateMany({
    where: { id, userId: user.id },
    data: { title: String(fd.get("title") || "Untitled product"), description: String(fd.get("description") || ""), tags: String(fd.get("tags") || ""),
      retailPrice: price > 0 ? price : undefined, personalizable: fd.get("personalizable") === "on" },
  });
  const intent = String(fd.get("intent") || "save");
  if (intent === "publish") await publish(id, user.id);
  revalidatePath("/app/products");
  redirect(intent === "publish" ? "/app/products?published=1" : `/app/products/${id}`);
}

async function publish(id: string, userId: string) {
  const product = await db.product.findFirstOrThrow({ where: { id, userId }, include: { store: true, blueprint: true } });
  let externalId = product.externalId;
  if (product.store.channel === "ETSY" && product.store.connected) {
    externalId = (await publishToEtsy(product.store, product).catch(() => null)) ?? externalId;
  }
  await db.product.update({ where: { id }, data: { status: "PUBLISHED", externalId } });
}

export async function productAction(fd: FormData) {
  const user = await seller();
  const id = String(fd.get("id"));
  const action = String(fd.get("action"));
  const p = await db.product.findFirst({ where: { id, userId: user.id } });
  if (!p) return;
  if (action === "publish") await publish(id, user.id);
  if (action === "unpublish") await db.product.update({ where: { id }, data: { status: "UNPUBLISHED" } });
  if (action === "delete") {
    const used = await db.orderItem.count({ where: { productId: id } });
    if (used) await db.product.update({ where: { id }, data: { status: "REMOVED" } });
    else await db.product.delete({ where: { id } });
  }
  if (action === "duplicate") {
    const { id: _id, createdAt, updatedAt, externalId, ...rest } = p;
    void _id; void createdAt; void updatedAt; void externalId;
    await db.product.create({ data: { ...rest, title: `Copy of ${p.title}`, status: "DRAFT" } });
  }
  revalidatePath("/app/products");
}

export async function bulkPublish(fd: FormData) {
  const user = await seller();
  const ids = fd.getAll("ids").map(String);
  for (const id of ids) await publish(id, user.id).catch(() => null);
  revalidatePath("/app/products");
}

export async function orderAction(fd: FormData) {
  const user = await seller();
  const id = String(fd.get("id"));
  const order = await db.order.findFirst({ where: { id, sellerId: user.id } });
  if (!order) return;
  const action = String(fd.get("action"));
  if (action === "approve") await sendToProduction(id);
  if (action === "cancel") await cancelOrder(id);
  if (action === "hold") await db.order.update({ where: { id }, data: { status: "ON_HOLD" } });
  revalidatePath("/app/orders");
  revalidatePath(`/app/orders/${id}`);
}

export async function createManualOrder(fd: FormData) {
  const user = await seller();
  const { store } = await activeStore(user.id);
  if (!store) return;
  const productId = String(fd.get("productId"));
  const qty = Math.max(1, parseInt(String(fd.get("quantity") || "1")));
  const product = await db.product.findFirstOrThrow({ where: { id: productId, userId: user.id }, include: { blueprint: { include: { offers: true } } } });
  const offer = product.blueprint.offers.find((o) => o.providerId === product.providerId)!;
  const sample = fd.get("sample") === "on";
  const order = await db.order.create({
    data: {
      number: await nextOrderNumber(), storeId: product.storeId, sellerId: user.id, source: sample ? "SAMPLE" : "MANUAL",
      customerName: String(fd.get("name") || user.name), customerEmail: String(fd.get("email") || user.email),
      address: JSON.stringify({ line1: fd.get("line1"), city: fd.get("city"), state: fd.get("state"), zip: fd.get("zip"), country: fd.get("country") || "US" }),
      retailTotal: sample ? 0 : product.retailPrice * qty, productionCost: offer.price * qty, shippingCost: shippingFor([{ shipping: offer.shipping, quantity: qty }]),
      items: { create: [{ productId, color: String(fd.get("color")), size: String(fd.get("size")), quantity: qty, retailPrice: product.retailPrice, cost: offer.price }] },
    },
  });
  if (fd.get("sendNow") === "on") await sendToProduction(order.id);
  redirect(`/app/orders/${order.id}`);
}

export async function topUp(fd: FormData) {
  const user = await seller();
  const amount = Math.round(parseFloat(String(fd.get("amount") || "0")) * 100);
  if (amount < 500 || amount > 1000000) return;
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { walletBalance: { increment: amount } } }),
    db.transaction.create({ data: { userId: user.id, type: "TOPUP", amount, description: "Wallet top-up (test mode)" } }),
  ]);
  // Retry orders that were waiting on funds
  const waiting = await db.order.findMany({ where: { sellerId: user.id, status: "PAYMENT_NOT_RECEIVED" } });
  for (const o of waiting) await sendToProduction(o.id);
  revalidatePath("/app/wallet");
}

export async function upgradePlan() {
  const user = await seller();
  await db.user.update({ where: { id: user.id }, data: { plan: user.plan === "PREMIUM" ? "FREE" : "PREMIUM" } });
  revalidatePath("/app", "layout");
}

export async function updateAccount(fd: FormData) {
  const user = await requireUser();
  const name = String(fd.get("name") || "").trim();
  if (name) await db.user.update({ where: { id: user.id }, data: { name } });
  revalidatePath("/app/account");
  revalidatePath("/account");
}
