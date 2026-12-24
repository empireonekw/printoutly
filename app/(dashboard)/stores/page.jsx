import StoreList from "@/components/dashboard/StoreList";
import { plain } from "@/lib/api";
import { requirePageUser } from "@/lib/auth";
import { platforms } from "@/lib/webhooks";
import Product from "@/models/Product";
import Store from "@/models/Store";

export const metadata = { title: "Stores" };

export default async function Stores() {
  const user = await requirePageUser();
  const [stores, products] = await Promise.all([
    Store.find({ user: user._id }).sort({ createdAt: -1 }).lean(),
    Product.countDocuments({ user: user._id, archived: false }),
  ]);
  const headers = Object.fromEntries(Object.entries(platforms).map(([k, p]) => [k, p.header]));
  return <StoreList stores={plain(stores)} headers={headers} hasProducts={products > 0} appUrl={process.env.APP_URL || ""} />;
}
