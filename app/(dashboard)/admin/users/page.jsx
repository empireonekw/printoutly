import Link from "next/link";
import { Filters, Pager, Search, Table } from "@/components/admin/Parts";
import { Badge, PageHeader } from "@/components/ui";
import { contains, paged, readQuery, requireAdminPage } from "@/lib/admin";
import { fullDate, money } from "@/lib/format";
import { payments } from "@/lib/payments";
import Order from "@/models/Order";
import User from "@/models/User";

export const metadata = { title: "Users" };
const SHOW = { sellers: { role: "merchant" }, admins: { role: "admin" }, suspended: { suspendedAt: { $exists: true } } };

export default async function Users({ searchParams }) {
  await requireAdminPage();
  const { q, page, show } = await readQuery(searchParams, "show", Object.keys(SHOW));
  const match = q ? { $or: ["name", "businessName", "email"].map((f) => ({ [f]: contains(q) })) } : {};
  const [all, sellers, admins, suspended, list] = await Promise.all([
    User.countDocuments(match),
    ...Object.values(SHOW).map((w) => User.countDocuments({ ...match, ...w })),
    paged(User, { ...match, ...SHOW[show] }, page, (f) => f.sort({ createdAt: -1 })),
  ]);
  const [totals, balances] = await Promise.all([
    Order.aggregate([
      { $match: { user: { $in: list.rows.map((u) => u._id) } } },
      { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: { $cond: [{ $eq: ["$payment", "captured"] }, "$costCents", 0] } } } },
    ]),
    Promise.all(list.rows.map((u) => payments.getBalance(String(u._id)))),
  ]);
  const of = Object.fromEntries(totals.map((t) => [t._id, t]));
  return (
    <>
      <PageHeader title="Users" sub="Open a user to see their details, orders, stores and money, or to change their account." />
      <Search action="/admin/users" q={q} keep={{ show }} label="Name, shop or email" />
      <Filters base="/admin/users" name="show" value={show} params={{ q }} options={[["", "All", all], ["sellers", "Sellers", sellers], ["admins", "Admins", admins], ["suspended", "Suspended", suspended]]} />
      <Table head={[["Name"], ["Email"], ["Joined"], ["Status"], ["Orders", true], ["Spent", true], ["Wallet", true]]} min="min-w-[860px]" empty={!list.rows.length && "No users match."}>
        {list.rows.map((u, i) => (
          <tr key={String(u._id)} className="hover:bg-mist">
            <td><Link href={`/admin/users/${u._id}`} className="link">{u.name}</Link>{u.businessName && <span className="block text-sm text-soft">{u.businessName}</span>}</td>
            <td>{u.email}</td>
            <td className="whitespace-nowrap">{fullDate(u.createdAt)}</td>
            <td>{u.suspendedAt ? <Badge tone="red">Suspended</Badge> : u.role === "admin" ? <Badge tone="blue">Admin</Badge> : <Badge tone="green">Active</Badge>}</td>
            <td className="text-right">{of[u._id]?.orders ?? 0}</td>
            <td className="text-right">{money(of[u._id]?.spent)}</td>
            <td className="text-right">{money(balances[i].available + balances[i].held)}</td>
          </tr>
        ))}
      </Table>
      <Pager base="/admin/users" page={list.page} pages={list.pages} params={{ q, show }} />
    </>
  );
}
