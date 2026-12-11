import Mockup from "./Mockup";
import { parse, type Color, type Design } from "@/lib/utils";

type P = { design: string; colors: string; blueprint: { mockupType: string; colors: string } };
export function colorHex(bpColors: string, name: string) {
  return parse<Color[]>(bpColors, []).find((c) => c.name === name)?.hex ?? "#ffffff";
}
export default function ProductThumb({ product, color, area = "Front side", className = "w-full" }: { product: P; color?: string; area?: string; className?: string }) {
  const design = parse<Design>(product.design, {});
  const chosen = color ?? parse<string[]>(product.colors, [])[0] ?? "White";
  return <Mockup type={product.blueprint.mockupType} color={colorHex(product.blueprint.colors, chosen)} layers={design[area] ?? []} area={area} className={className} />;
}
