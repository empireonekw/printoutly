import CatalogBrowser from "@/components/CatalogBrowser";
import { Empty, PageHeader } from "@/components/ui";
import { plain } from "@/lib/api";
import { requirePageUser } from "@/lib/auth";
import CatalogItem from "@/models/CatalogItem";

export const metadata = { title: "Catalog" };

export default async function Catalog() {
  await requirePageUser();
  const items = plain(await CatalogItem.find().sort({ sort: 1 }).lean());
  return (
    <>
      <PageHeader title="Catalog" sub="Prices include printing. Choose a blank to open it in the design editor." />
      {items.length ? <CatalogBrowser items={items} base="/catalog" linkFor="editor" /> : <Empty title="The catalog is empty" text="Run npm run seed in the project folder to load the products." />}
    </>
  );
}
