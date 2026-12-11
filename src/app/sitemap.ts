import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [blueprints, stores, products] = await Promise.all([
    db.blueprint.findMany({ where: { active: true }, select: { id: true, createdAt: true } }),
    db.store.findMany({ where: { channel: "POPUP", products: { some: { status: "PUBLISHED" } } }, select: { slug: true, createdAt: true } }),
    db.product.findMany({ where: { status: "PUBLISHED", store: { channel: "POPUP" } }, select: { id: true, updatedAt: true, store: { select: { slug: true } } } }),
  ]);
  const u = (p: string) => `${SITE_URL}${p}`;
  return [
    { url: u("/"), changeFrequency: "weekly", priority: 1 },
    { url: u("/catalog"), changeFrequency: "daily", priority: 0.9 },
    { url: u("/pricing"), changeFrequency: "monthly", priority: 0.7 },
    { url: u("/signup"), changeFrequency: "yearly", priority: 0.4 },
    ...blueprints.map((b) => ({ url: u(`/catalog/${b.id}`), lastModified: b.createdAt, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...stores.map((s) => ({ url: u(`/shop/${s.slug}`), lastModified: s.createdAt, changeFrequency: "daily" as const, priority: 0.6 })),
    ...products.map((p) => ({ url: u(`/shop/${p.store.slug}/p/${p.id}`), lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
