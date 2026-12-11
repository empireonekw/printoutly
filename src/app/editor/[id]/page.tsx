import { notFound } from "next/navigation";
import { PRIVATE } from "@/lib/seo";
import { readdir } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import Editor from "@/components/Editor";
import { parse, type Color, type Design } from "@/lib/utils";

export const metadata = { title: "Product editor", ...PRIVATE };

export default async function EditorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ product?: string; provider?: string }> }) {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const { id } = await params;
  const sp = await searchParams;
  const bp = await db.blueprint.findUnique({ where: { id }, include: { offers: { include: { provider: true }, orderBy: { price: "asc" } } } });
  if (!bp) notFound();
  const product = sp.product ? await db.product.findFirst({ where: { id: sp.product, userId: user.id } }) : null;
  const uploads = await db.upload.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { id: true, url: true, name: true } });
  const graphics = (await readdir(path.join(process.cwd(), "public", "graphics"))).filter((f) => f.endsWith(".svg")).map((f) => `/graphics/${f}`);
  return (
    <Editor
      blueprint={{ id: bp.id, title: bp.title, brand: bp.brand, model: bp.model, image: bp.image, mockupType: bp.mockupType,
        colors: parse<Color[]>(bp.colors, []), sizes: parse<string[]>(bp.sizes, []), printAreas: parse<string[]>(bp.printAreas, ["Front side"]) }}
      offers={bp.offers.map((o) => ({ providerId: o.providerId, name: o.provider.name, price: o.price, location: `${o.provider.location}, ${o.provider.country}` }))}
      product={product ? { id: product.id, design: parse<Design>(product.design, {}), colors: parse<string[]>(product.colors, []), sizes: parse<string[]>(product.sizes, []), providerId: product.providerId, title: product.title } : undefined}
      initialProvider={sp.provider}
      uploads={uploads}
      graphics={graphics}
    />
  );
}
