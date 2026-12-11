"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cancelOrder, sendToProduction } from "@/lib/orders";
import { slugify } from "@/lib/utils";

const admin = () => requireUser(["ADMIN"]);
const lines = (v: FormDataEntryValue | null) => String(v || "").split(/\n|,/).map((s) => s.trim()).filter(Boolean);

export async function updateUser(fd: FormData) {
  const me = await admin();
  const id = String(fd.get("id"));
  const action = String(fd.get("action"));
  if (id === me.id && action !== "wallet") return;
  if (action === "role") await db.user.update({ where: { id }, data: { role: String(fd.get("role")) } });
  if (action === "suspend") await db.user.update({ where: { id }, data: { status: "SUSPENDED" } });
  if (action === "activate") await db.user.update({ where: { id }, data: { status: "ACTIVE" } });
  if (action === "plan") await db.user.update({ where: { id }, data: { plan: String(fd.get("plan")) } });
  if (action === "wallet") {
    const amount = Math.round(parseFloat(String(fd.get("amount") || "0")) * 100);
    if (amount) await db.$transaction([
      db.user.update({ where: { id }, data: { walletBalance: { increment: amount } } }),
      db.transaction.create({ data: { userId: id, type: "ADJUSTMENT", amount, description: String(fd.get("note") || "Admin adjustment") } }),
    ]);
  }
  if (action === "delete") await db.user.delete({ where: { id } });
  revalidatePath("/admin/users");
}

export async function saveBlueprint(fd: FormData) {
  await admin();
  const id = String(fd.get("id") || "");
  const colors = lines(fd.get("colors")).map((c) => { const [name, hex] = c.split(":").map((x) => x.trim()); return { name, hex: hex || "#ffffff" }; });
  const data = {
    title: String(fd.get("title")), brand: String(fd.get("brand")), model: String(fd.get("model")), description: String(fd.get("description")),
    mockupType: String(fd.get("mockupType")), image: String(fd.get("image")), categoryId: String(fd.get("categoryId")),
    gallery: JSON.stringify(lines(fd.get("gallery"))), colors: JSON.stringify(colors), sizes: JSON.stringify(lines(fd.get("sizes"))),
    printAreas: JSON.stringify(lines(fd.get("printAreas"))), methods: JSON.stringify(lines(fd.get("methods"))), badges: JSON.stringify(lines(fd.get("badges"))),
    active: fd.get("active") === "on",
  };
  const bp = id ? await db.blueprint.update({ where: { id }, data }) : await db.blueprint.create({ data });
  // offers: rows like providerId|price|shipping
  const providers = await db.printProvider.findMany();
  for (const p of providers) {
    const price = parseFloat(String(fd.get(`price_${p.id}`) || ""));
    const ship = parseFloat(String(fd.get(`ship_${p.id}`) || ""));
    if (price > 0) await db.providerOffer.upsert({ where: { blueprintId_providerId: { blueprintId: bp.id, providerId: p.id } }, create: { blueprintId: bp.id, providerId: p.id, price: Math.round(price * 100), shipping: Math.round((ship || 0) * 100) }, update: { price: Math.round(price * 100), shipping: Math.round((ship || 0) * 100) } });
    else if (!(await db.product.count({ where: { blueprintId: bp.id, providerId: p.id } }))) await db.providerOffer.deleteMany({ where: { blueprintId: bp.id, providerId: p.id } });
  }
  revalidatePath("/admin/catalog");
  redirect("/admin/catalog");
}

export async function toggleBlueprint(fd: FormData) {
  await admin();
  const id = String(fd.get("id"));
  const bp = await db.blueprint.findUniqueOrThrow({ where: { id } });
  await db.blueprint.update({ where: { id }, data: { active: !bp.active } });
  revalidatePath("/admin/catalog");
}

export async function saveCategory(fd: FormData) {
  await admin();
  const name = String(fd.get("name") || "").trim();
  if (!name) return;
  await db.category.create({ data: { name, slug: slugify(name) + (Date.now() % 1000), group: String(fd.get("group")), image: String(fd.get("image") || "") } });
  revalidatePath("/admin/catalog");
}

export async function saveProvider(fd: FormData) {
  await admin();
  const id = String(fd.get("id") || "");
  const data = { name: String(fd.get("name")), location: String(fd.get("location")), country: String(fd.get("country")), rating: parseFloat(String(fd.get("rating") || "4.5")), productionDays: parseFloat(String(fd.get("productionDays") || "2")), active: fd.get("active") === "on" };
  if (id) await db.printProvider.update({ where: { id }, data }); else await db.printProvider.create({ data });
  revalidatePath("/admin/providers");
}

export async function adminOrder(fd: FormData) {
  await admin();
  const id = String(fd.get("id"));
  const action = String(fd.get("action"));
  if (action === "production") await sendToProduction(id);
  else if (action === "cancel") await cancelOrder(id);
  else if (action === "status") {
    const status = String(fd.get("status"));
    const tracking = String(fd.get("tracking") || "") || undefined;
    await db.order.update({ where: { id }, data: { status, tracking, carrier: tracking ? String(fd.get("carrier") || "USPS") : undefined } });
  }
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
}

export async function adminProduct(fd: FormData) {
  await admin();
  const id = String(fd.get("id"));
  const action = String(fd.get("action"));
  await db.product.update({ where: { id }, data: { status: action === "takedown" ? "UNPUBLISHED" : "PUBLISHED" } });
  revalidatePath("/admin/products");
}

export async function saveSettings(fd: FormData) {
  await admin();
  for (const [k, v] of fd.entries()) if (!k.startsWith("$")) await db.platformSetting.upsert({ where: { key: k }, create: { key: k, value: String(v) }, update: { value: String(v) } });
  revalidatePath("/admin/settings");
}

/** Owner enters platform integration keys once. Blank fields keep the saved value; "clear" removes it. */
export async function saveIntegrationKeys(fd: FormData) {
  await admin();
  const { INTEGRATION_KEYS } = await import("@/lib/config");
  for (const key of INTEGRATION_KEYS) {
    const v = String(fd.get(key) ?? "").trim();
    if (fd.get(`clear:${key}`) === "on") await db.platformSetting.deleteMany({ where: { key } });
    else if (v) await db.platformSetting.upsert({ where: { key }, create: { key, value: v }, update: { value: v } });
  }
  revalidatePath("/admin/integrations");
  revalidatePath("/app/stores");
  redirect("/admin/integrations?saved=1");
}
