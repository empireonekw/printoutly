import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { blueprintProviders, listBlueprints, providerVariants } from "@/lib/printify";
import { slugify } from "@/lib/utils";

/** Admin-only: import N catalog blueprints (and their providers/variants) from Printify into the Printoutly catalog. */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const user = await getUser();
  if (!user || user.role !== "ADMIN") return NextResponse.redirect(new URL("/login", url), 303);
  const fd = await req.formData();
  const limit = Math.min(50, Math.max(1, parseInt(String(fd.get("limit") || "10"))));
  try {
    const bps = (await listBlueprints()).slice(0, limit);
    let cat = await db.category.findUnique({ where: { slug: "imported" } });
    if (!cat) cat = await db.category.create({ data: { name: "Imported", slug: "imported", group: "Accessories", image: "" } });
    let n = 0;
    for (const b of bps) {
      const title = b.title.trim();
      if (await db.blueprint.findFirst({ where: { title, brand: b.brand } })) continue;
      const providers = (await blueprintProviders(b.id)).slice(0, 3);
      const colors = new Map<string, string>(); const sizes = new Set<string>();
      if (providers[0]) {
        const { variants } = await providerVariants(b.id, providers[0].id);
        variants.forEach((v) => { if (v.options.color) colors.set(v.options.color, "#ffffff"); if (v.options.size) sizes.add(v.options.size); });
      }
      const t = title.toLowerCase();
      const mockupType = t.includes("hood") ? "hoodie" : t.includes("sweat") ? "sweatshirt" : t.includes("mug") ? "mug" : t.includes("poster") ? "poster"
        : t.includes("canvas") ? "canvas" : t.includes("pillow") ? "pillow" : t.includes("tote") ? "tote" : t.includes("case") ? "phonecase" : t.includes("hat") || t.includes("cap") ? "cap" : t.includes("sticker") ? "sticker" : "tee";
      const bp = await db.blueprint.create({ data: {
        title, brand: b.brand, model: b.model, description: b.description.replace(/<[^>]+>/g, " ").slice(0, 1200), mockupType, categoryId: cat.id,
        image: b.images[0] ?? "", gallery: JSON.stringify(b.images.slice(1, 6)),
        colors: JSON.stringify([...colors.keys()].slice(0, 20).map((name) => ({ name, hex: "#ffffff" }))), sizes: JSON.stringify([...sizes].slice(0, 12)),
      } });
      for (const p of providers) {
        let prov = await db.printProvider.findFirst({ where: { name: p.title } });
        if (!prov) prov = await db.printProvider.create({ data: { name: p.title, location: p.location?.city ?? "", country: p.location?.country ?? "" } });
        await db.providerOffer.create({ data: { blueprintId: bp.id, providerId: prov.id, price: 999, shipping: 499 } });
      }
      void slugify; n++;
    }
    return NextResponse.redirect(new URL(`/admin/integrations?imported=${n}`, url), 303);
  } catch (e) {
    return NextResponse.redirect(new URL(`/admin/integrations?error=${encodeURIComponent((e as Error).message.slice(0, 200))}`, url), 303);
  }
}
