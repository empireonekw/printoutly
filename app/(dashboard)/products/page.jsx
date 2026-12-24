import Link from "next/link";
import ProductList from "@/components/dashboard/ProductList";
import { Empty, Icon, PageHeader } from "@/components/ui";
import { plain } from "@/lib/api";
import { requirePageUser } from "@/lib/auth";
import Product from "@/models/Product";
import "@/models/CatalogItem";
import "@/models/Store";

export const metadata = { title: "Products" };

export default async function Products() {
  const user = await requirePageUser();
  const products = plain(await Product.find({ user: user._id, archived: false }).sort({ createdAt: -1 }).populate("catalogItem").populate("stores", "name").lean());
  return (
    <>
      <PageHeader title="Products" sub="Everything you have designed. Copy a SKU into your shop listing so its orders reach us.">
        <Link href="/products/new" className="btn btn-primary"><Icon name="plus" />New product</Link>
      </PageHeader>
      {products.length ? <ProductList products={products} /> : <Empty title="No products yet" text="Pick a blank, add your art or words, and set a price." href="/products/new" action="Design a product" />}
    </>
  );
}
