import { after } from "next/server";
import OrderList from "@/components/dashboard/OrderList";
import { contains, paged, readQuery } from "@/lib/admin";
import { plain } from "@/lib/api";
import { requirePageUser } from "@/lib/auth";
import { ORDER_STATUS } from "@/lib/format";
import { syncStaleStores } from "@/lib/etsySync";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";
import "@/models/CatalogItem";

export const metadata = { title: "Orders" };

export default async function Orders({ searchParams }) {
  const user = await requirePageUser();
  if (user.role === "admin") return <AllOrders searchParams={searchParams} />;
  after(() => syncStaleStores(user._id));
  const { id } = await searchParams;
  const [orders, products] = await Promise.all([
    Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(200).lean(),
    Product.find({ user: user._id, archived: false, blocked: { $ne: true } }).select("title colors catalogItem").populate("catalogItem", "sizes").lean(),
  ]);
  return <OrderList orders={plain(orders)} products={plain(products)} openId={typeof id === "string" ? id : null} />;
}

const OWNER = ["user", "name businessName"];

/** Every merchant's orders: searched, filtered and paged in the database, so old open orders are never out of reach. */
async function AllOrders({ searchParams }) {
  const { id } = await searchParams;
  const { q, page, status } = await readQuery(searchParams, "status", Object.keys(ORDER_STATUS));
  const where = {};
  if (q) {
    const owners = await User.find({ $or: ["name", "businessName", "email"].map((f) => ({ [f]: contains(q) })) }).distinct("_id");
    where.$or = [{ user: { $in: owners } }, ...["number", "tracking", "storeName", "customer.name", "customer.email", "items.title", "items.sku"].map((f) => ({ [f]: contains(q) }))];
  }
  const linkedId = typeof id === "string" && /^[a-f\d]{24}$/i.test(id) ? id : null;
  const [counts, list, linked] = await Promise.all([
    Order.aggregate([{ $match: where }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    paged(Order, status ? { ...where, status } : where, page, (f) => f.sort({ createdAt: -1 }).populate(...OWNER)),
    linkedId && Order.findById(linkedId).populate(...OWNER).lean(),
  ]);
  const admin = { q, status, page: list.page, pages: list.pages, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])), linked: linked && plain(linked) };
  return <OrderList orders={plain(list.rows)} products={[]} admin={admin} openId={linkedId} />;
}
