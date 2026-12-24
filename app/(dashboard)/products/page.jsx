import Link from "next/link";
import ProductList from "@/components/dashboard/ProductList";
import { Empty, Icon, PageHeader } from "@/components/ui";
import { plain } from "@/lib/api";
import { requirePageUser } from "@/lib/auth";
import Product from "@/models/Product";
import "@/models/CatalogItem";
import Store from "@/models/Store";

export const metadata = { title: "Products" };

export default async function Products() {
  const user = await requirePageUser();
  const products = plain(await Product.find({ user: user._id, archived: false }).sort({ createdAt: -1 }).populate("catalogItem").populate("stores", "name").lean());
  const etsyStores = plain(await Store.find({ user: user._id, "etsy.shopId": { $exists: true } }).select("name etsy.shopId").sort({ createdAt: -1 }).lean());
  return (
    <>
      <PageHeader title="Products" sub="Everything you have designed. Publish to Etsy, or copy the SKUs into your own shop listing so its orders reach us.">
        <Link href="/products/new" className="btn btn-primary"><Icon name="plus" />New product</Link>
      </PageHeader>
      {products.length ? <ProductList products={products} etsyStores={etsyStores} /> : <Empty title="No products yet" text="Pick a blank, add your art or words, and set a price." href="/products/new" action="Design a product" />}
    </>
  );
}
