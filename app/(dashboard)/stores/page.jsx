import { after } from "next/server";
import StoreList from "@/components/dashboard/StoreList";
import { plain } from "@/lib/api";
import { requirePageUser } from "@/lib/auth";
import { etsyReady } from "@/lib/etsy";
import { syncStaleStores } from "@/lib/etsySync";
import { platforms } from "@/lib/webhooks";
import Product from "@/models/Product";
import Store from "@/models/Store";

export const metadata = { title: "Stores" };

export default async function Stores({ searchParams }) {
  const user = await requirePageUser();
  const { etsy } = await searchParams;
  after(() => syncStaleStores(user._id));
  const [stores, products] = await Promise.all([
    Store.find({ user: user._id }).sort({ createdAt: -1 }).lean(),
    Product.countDocuments({ user: user._id, archived: false }),
  ]);
  const headers = Object.fromEntries(Object.entries(platforms).map(([k, p]) => [k, p.header]));
  return <StoreList etsyReady={etsyReady()} etsyResult={typeof etsy === "string" ? etsy : null} stores={plain(stores)} headers={headers} hasProducts={products > 0} appUrl={process.env.APP_URL || ""} />;
}
