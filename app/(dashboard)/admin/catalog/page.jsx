import CatalogPrices from "@/components/admin/CatalogPrices";
import { PageHeader } from "@/components/ui";
import { requireAdminPage } from "@/lib/admin";
import { plain } from "@/lib/api";
import CatalogItem from "@/models/CatalogItem";

export const metadata = { title: "Catalog prices" };

export default async function Catalog() {
  await requireAdminPage();
  return (
    <>
      <PageHeader title="Catalog" sub="What you charge sellers for each blank, and the retail price you suggest." />
      <CatalogPrices items={plain(await CatalogItem.find().sort({ sort: 1 }).lean())} />
    </>
  );
}
