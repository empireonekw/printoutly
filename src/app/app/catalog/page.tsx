import CatalogBrowser from "@/components/CatalogBrowser";
import { requireUser } from "@/lib/auth";
export const metadata = { title: "Catalog" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const sp = await searchParams;
  return <CatalogBrowser base="/app/catalog" group={sp.group} category={sp.category} q={sp.q} premium={user.plan === "PREMIUM"} />;
}
