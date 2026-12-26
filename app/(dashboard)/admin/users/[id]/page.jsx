import Link from "next/link";
import { notFound } from "next/navigation";
import { LogList, Stats, Table } from "@/components/admin/Parts";
import ProductGrid from "@/components/admin/ProductGrid";
import UserActions, { UserNote } from "@/components/admin/UserActions";
import { Badge, PageHeader } from "@/components/ui";
import { requireAdminPage } from "@/lib/admin";
import { plain } from "@/lib/api";
import { dayTime, fullDate, LEDGER_TYPE, money, ORDER_STATUS, PLATFORM } from "@/lib/format";
import { payments } from "@/lib/payments";
import AdminLog from "@/models/AdminLog";
import "@/models/CatalogItem";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Store from "@/models/Store";
import User from "@/models/User";

export const metadata = { title: "User" };

export default async function UserPage({ params }) {
  const admin = await requireAdminPage();
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  const user = await User.findById(id).lean();
  if (!user) notFound();
  const own = { user: user._id };
  const [balance, ledger, orders, totals, products, productCount, stores, log] = await Promise.all([
    payments.getBalance(id),
    payments.listLedger(id, { limit: 15 }),
    Order.find(own).sort({ createdAt: -1 }).limit(10).lean(),
    Order.aggregate([{ $match: own }, { $group: { _id: null, n: { $sum: 1 }, spent: { $sum: { $cond: [{ $eq: ["$payment", "captured"] }, "$costCents", 0] } }, sales: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 0, "$retailCents"] } } } }]),
    Product.find(own).sort({ createdAt: -1 }).limit(8).populate("catalogItem", "colors").populate("user", "name businessName").lean(),
    Product.countDocuments(own),
    Store.find(own).sort({ createdAt: -1 }).lean(),
    AdminLog.find(own).sort({ at: -1 }).limit(10).lean(),
  ]);
  const sum = totals[0] ?? { n: 0, spent: 0, sales: 0 };
  const search = encodeURIComponent(user.email);
  const heading = (title, href, label) => <div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl">{title}</h2>{href && <Link href={href} className="link">{label}</Link>}</div>;

  return (
    <>
      <Link href="/admin/users" className="link mb-3 inline-block">All users</Link>
      <PageHeader title={user.name} sub={user.businessName || undefined}>
        {user.suspendedAt ? <Badge tone="red">Suspended</Badge> : user.role === "admin" ? <Badge tone="blue">Admin</Badge> : <Badge tone="green">Active</Badge>}
      </PageHeader>
      {user.suspendedAt && <p className="mb-6 rounded-tile bg-tomato-tint p-5"><b>Suspended {fullDate(user.suspendedAt)}.</b> {user.suspendReason}</p>}
      <div className="mb-6"><UserActions user={plain(user)} available={balance.available} self={admin._id.equals(user._id)} /></div>
      <Stats items={[
        ["Wallet", money(balance.available), `${money(balance.held)} reserved for orders`],
        ["Paid to Printoutly", money(sum.spent), "For orders sent to production"],
        ["Their sales", money(sum.sales), "What their customers paid"],
        ["Orders", sum.n, `${productCount} ${productCount === 1 ? "product" : "products"}, ${stores.length} ${stores.length === 1 ? "store" : "stores"}`],
      ]} />

      <div className="mt-6 grid gap-6 *:min-w-0 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="mb-4 text-xl">Details</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 [&_dd]:min-w-0 [&_dd]:break-words [&_dt]:text-soft">
            <dt>Email</dt><dd><a href={`mailto:${user.email}`} className="link">{user.email}</a></dd>
            <dt>Shop name</dt><dd>{user.businessName || "Not given"}</dd>
            <dt>Joined</dt><dd>{fullDate(user.createdAt)}</dd>
            <dt>Role</dt><dd>{user.role === "admin" ? "Admin" : "Seller"}</dd>
            <dt>User ID</dt><dd className="select-all">{id}</dd>
          </dl>
        </section>
        <section className="panel p-6"><UserNote key={user.adminNote} user={{ _id: id, adminNote: user.adminNote ?? "" }} /></section>
      </div>

      <section className="mt-8">
        {heading("Latest orders", sum.n > 10 && `/orders?q=${search}`, `All ${sum.n} orders`)}
        <Table head={[["Order"], ["Date"], ["Customer"], ["Status"], ["Cost", true], ["Customer paid", true]]} empty={!orders.length && "No orders yet."}>
          {orders.map((o) => (
            <tr key={String(o._id)} className="hover:bg-mist">
              <td><Link href={`/orders?id=${o._id}`} className="link">{o.number}</Link></td><td className="whitespace-nowrap">{fullDate(o.createdAt)}</td><td>{o.customer?.name}</td>
              <td><Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge></td><td className="text-right">{money(o.costCents)}</td><td className="text-right">{money(o.retailCents)}</td>
            </tr>
          ))}
        </Table>
      </section>
      <section className="mt-8">
        {heading("Stores")}
        <Table head={[["Store"], ["Platform"], ["Connected"], ["Last order"], ["Status"]]} empty={!stores.length && "No stores connected."}>
          {stores.map((s) => (
            <tr key={String(s._id)}><td className="font-semibold">{s.name}<span className="block text-sm font-normal break-all text-soft">{s.url}</span></td><td>{PLATFORM[s.platform]}</td><td className="whitespace-nowrap">{fullDate(s.createdAt)}</td><td className="whitespace-nowrap">{s.lastEventAt ? fullDate(s.lastEventAt) : "None yet"}</td>
              <td>{s.etsy?.needsReconnect ? <Badge tone="red">Needs reconnecting</Badge> : <Badge tone="green">Connected</Badge>}</td></tr>
          ))}
        </Table>
      </section>
      <section className="mt-8">
        {heading("Products", productCount > 8 && `/admin/products?q=${search}`, `All ${productCount} products`)}
        {products.length ? <ProductGrid products={plain(products)} /> : <p className="rounded-tile bg-mist p-8 text-center text-soft">No products yet.</p>}
      </section>
      <div className="mt-8 grid gap-8 *:min-w-0 xl:grid-cols-[1.4fr_1fr]">
        <section>
          {heading("Wallet history", `/admin/money?q=${search}`, "All wallet history")}
          <Table head={[["Date"], ["Type"], ["Details"], ["Amount", true]]} min="min-w-[480px]" empty={!ledger.length && "No money has moved yet."}>
            {ledger.map((e) => <tr key={e.id}><td className="whitespace-nowrap">{dayTime(e.at)}</td><td><Badge tone={LEDGER_TYPE[e.type].tone}>{LEDGER_TYPE[e.type].label}</Badge></td><td>{e.memo}</td><td className="text-right font-semibold">{money(e.amountCents)}</td></tr>)}
          </Table>
        </section>
        <section>
          {heading("Admin activity")}
          <LogList rows={plain(log).map((r) => ({ ...r, when: dayTime(r.at) }))} />
        </section>
      </div>
    </>
  );
}
