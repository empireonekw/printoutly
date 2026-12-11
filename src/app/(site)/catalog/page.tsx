import CatalogBrowser from "@/components/CatalogBrowser";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Product Catalog: T-shirts, Hoodies, Mugs, Wall Art", description: "Browse print on demand products: t-shirts, sweatshirts, hoodies, mugs, posters, canvas, phone cases, tote bags and more. Compare print providers and prices.", path: "/catalog" });
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return <main className="mx-auto max-w-7xl px-6 py-10"><h1 className="sr-only">Print on demand product catalog</h1><CatalogBrowser base="/catalog" group={sp.group} category={sp.category} q={sp.q} /></main>;
}
