import { Filters, Pager, Search } from "@/components/admin/Parts";
import ProductGrid from "@/components/admin/ProductGrid";
import { PageHeader } from "@/components/ui";
import { contains, paged, readQuery, requireAdminPage } from "@/lib/admin";
import { plain } from "@/lib/api";
import "@/models/CatalogItem";
import Product from "@/models/Product";
import User from "@/models/User";

export const metadata = { title: "All products" };
const SHOW = { live: { archived: false, blocked: { $ne: true } }, down: { blocked: true }, archived: { archived: true } };

export default async function Products({ searchParams }) {
  await requireAdminPage();
  const { q, page, show } = await readQuery(searchParams, "show", Object.keys(SHOW));
  const where = {};
  if (q) {
    const owners = await User.find({ $or: ["name", "businessName", "email"].map((f) => ({ [f]: contains(q) })) }).distinct("_id");
    where.$or = [{ user: { $in: owners } }, { title: contains(q) }, { sku: contains(q) }];
  }
  const [all, live, down, archived, list] = await Promise.all([
    Product.countDocuments(where),
    ...Object.values(SHOW).map((w) => Product.countDocuments({ ...where, ...w })),
    paged(Product, { ...where, ...SHOW[show] }, page, (f) => f.sort({ createdAt: -1 }).populate("catalogItem", "colors").populate("user", "name businessName")),
  ]);
  return (
    <>
      <PageHeader title="Products" sub="Every design sellers have made. Take one down if it breaks the rules or copies someone's work." />
      <Search action="/admin/products" q={q} keep={{ show }} label="Product, SKU or seller" />
      <Filters base="/admin/products" name="show" value={show} params={{ q }} options={[["", "All", all], ["live", "Live", live], ["down", "Taken down", down], ["archived", "Archived", archived]]} />
      {list.rows.length ? <ProductGrid products={plain(list.rows)} /> : <p className="rounded-tile bg-mist p-8 text-center text-soft">No products match.</p>}
      <Pager base="/admin/products" page={list.page} pages={list.pages} params={{ q, show }} />
    </>
  );
}
