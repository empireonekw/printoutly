import { Filters, Pager, Search, Table, UserLink } from "@/components/admin/Parts";
import { Badge, PageHeader } from "@/components/ui";
import { contains, paged, readQuery, requireAdminPage } from "@/lib/admin";
import { fullDate, PLATFORM } from "@/lib/format";
import Order from "@/models/Order";
import Store from "@/models/Store";
import User from "@/models/User";

export const metadata = { title: "All stores" };
const PLATFORMS = ["etsy", "shopify", "woocommerce"];

export default async function Stores({ searchParams }) {
  await requireAdminPage();
  const { q, page, platform } = await readQuery(searchParams, "platform", PLATFORMS);
  const where = {};
  if (q) {
    const owners = await User.find({ $or: ["name", "businessName", "email"].map((f) => ({ [f]: contains(q) })) }).distinct("_id");
    where.$or = [{ user: { $in: owners } }, { name: contains(q) }, { url: contains(q) }];
  }
  const [counts, list] = await Promise.all([
    Store.aggregate([{ $match: where }, { $group: { _id: "$platform", n: { $sum: 1 } } }]),
    paged(Store, platform ? { ...where, platform } : where, page, (f) => f.sort({ createdAt: -1 }).populate("user", "name businessName")),
  ]);
  const orders = Object.fromEntries((await Order.aggregate([{ $match: { store: { $in: list.rows.map((s) => s._id) } } }, { $group: { _id: "$store", n: { $sum: 1 } } }])).map((o) => [o._id, o.n]));
  const n = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  return (
    <>
      <PageHeader title="Stores" sub="Every shop sellers have connected." />
      <Search action="/admin/stores" q={q} keep={{ platform }} label="Store, address or seller" />
      <Filters base="/admin/stores" name="platform" value={platform} params={{ q }} options={[["", "All", counts.reduce((a, c) => a + c.n, 0)], ...PLATFORMS.map((p) => [p, PLATFORM[p], n[p] ?? 0])]} />
      <Table head={[["Store"], ["Seller"], ["Platform"], ["Connected"], ["Last order"], ["Status"], ["Orders", true]]} min="min-w-[860px]" empty={!list.rows.length && "No stores match."}>
        {list.rows.map((s) => (
          <tr key={String(s._id)} className="hover:bg-mist">
            <td className="font-semibold">{s.name}<span className="block text-sm font-normal break-all text-soft">{s.url}</span></td><td><UserLink user={s.user} /></td><td>{PLATFORM[s.platform]}</td>
            <td className="whitespace-nowrap">{fullDate(s.createdAt)}</td><td className="whitespace-nowrap">{s.lastEventAt ? fullDate(s.lastEventAt) : "None yet"}</td>
            <td>{s.etsy?.needsReconnect ? <Badge tone="red">Needs reconnecting</Badge> : <Badge tone="green">Connected</Badge>}</td><td className="text-right">{orders[s._id] ?? 0}</td>
          </tr>
        ))}
      </Table>
      <Pager base="/admin/stores" page={list.page} pages={list.pages} params={{ q, platform }} />
    </>
  );
}
