import CatalogBrowser from "@/components/CatalogBrowser";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { hasSession } from "@/lib/auth";
import { getPublicCatalog } from "@/lib/publicCatalog";

export const metadata = {
  title: "Catalog",
  description: "Clothing, accessories and home goods you can print your designs on, with prices up front.",
};

export default async function Browse() {
  const [signedIn, items] = await Promise.all([hasSession(), getPublicCatalog()]);
  return (
    <>
      <SiteHeader signedIn={signedIn} />
      <main className="mx-auto min-h-dvh max-w-7xl px-5 pt-4 pb-20 sm:px-8">
        <h1 className="sr-only">Catalog</h1>
        <CatalogBrowser items={items} base="/browse" linkFor={signedIn ? "editor" : "register"} />
      </main>
      <SiteFooter items={items} signedIn={signedIn} />
    </>
  );
}
