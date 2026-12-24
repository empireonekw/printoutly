import { after } from "next/server";
import OrderList from "@/components/dashboard/OrderList";
import { plain } from "@/lib/api";
import { requirePageUser } from "@/lib/auth";
import { syncStaleStores } from "@/lib/etsySync";
import Order from "@/models/Order";
import Product from "@/models/Product";
import "@/models/CatalogItem";

export const metadata = { title: "Orders" };

export default async function Orders({ searchParams }) {
  const user = await requirePageUser();
  after(() => syncStaleStores(user._id));
  const isAdmin = user.role === "admin";
  const { id } = await searchParams;
  const [orders, products] = await Promise.all([
    Order.find(isAdmin ? {} : { user: user._id }).sort({ createdAt: -1 }).limit(200).lean(),
    isAdmin ? [] : Product.find({ user: user._id, archived: false }).select("title colors catalogItem").populate("catalogItem", "sizes").lean(),
  ]);
  return <OrderList orders={plain(orders)} products={plain(products)} isAdmin={isAdmin} openId={typeof id === "string" ? id : null} />;
}
