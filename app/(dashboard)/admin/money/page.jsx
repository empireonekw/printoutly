import { Filters, Pager, Search, Stats, Table, UserLink } from "@/components/admin/Parts";
import { Badge, PageHeader } from "@/components/ui";
import { contains, paged, readQuery, requireAdminPage } from "@/lib/admin";
import { dayTime, LEDGER_TYPE, money } from "@/lib/format";
import { payments } from "@/lib/payments";
import LedgerEntry from "@/models/LedgerEntry";
import User from "@/models/User";

export const metadata = { title: "Money" };

export default async function Money({ searchParams }) {
  await requireAdminPage();
  const { q, page, type } = await readQuery(searchParams, "type", Object.keys(LEDGER_TYPE));
  const where = {};
  if (q) {
    const owners = await User.find({ $or: ["name", "businessName", "email"].map((f) => ({ [f]: contains(q) })) }).distinct("_id");
    where.$or = [{ user: { $in: owners } }, { memo: contains(q) }];
  }
  const [wallets, sums, list] = await Promise.all([
    payments.getTotals(),
    LedgerEntry.aggregate([{ $match: where }, { $group: { _id: "$type", n: { $sum: 1 }, cents: { $sum: "$amountCents" } } }]),
    paged(LedgerEntry, type ? { ...where, type } : where, page, (f) => f.sort({ at: -1, _id: -1 }).populate("user", "name businessName")),
  ]);
  const of = Object.fromEntries(sums.map((s) => [s._id, s]));
  const cents = (t) => Math.abs(of[t]?.cents ?? 0);
  return (
    <>
      <PageHeader title="Money" sub="Every wallet movement. Test mode: these balances are simulated and no real money moves." />
      <Stats items={[
        ["In wallets now", money(wallets.available + wallets.held), `${money(wallets.held)} reserved for orders`],
        [q ? "Added, this search" : "Added by sellers", money(cents("topup"))],
        [q ? "Charged, this search" : "Charged for orders", money(cents("capture") - cents("refund")), "After refunds"],
        [q ? "Paid out, this search" : "Paid out", money(cents("payout"))],
      ]} />
      <div className="mt-6">
        <Search action="/admin/money" q={q} keep={{ type }} label="Seller, order or reason" />
        <Filters base="/admin/money" name="type" value={type} params={{ q }} options={[["", "All", sums.reduce((a, s) => a + s.n, 0)], ...Object.entries(LEDGER_TYPE).map(([k, v]) => [k, v.label, of[k]?.n ?? 0])]} />
      </div>
      <Table head={[["Date"], ["Seller"], ["Type"], ["Details"], ["Amount", true], ["Available after", true]]} min="min-w-[800px]" empty={!list.rows.length && "No money movements match."}>
        {list.rows.map((e) => (
          <tr key={e.entryId} className="hover:bg-mist">
            <td className="whitespace-nowrap">{dayTime(e.at)}</td><td><UserLink user={e.user} /></td><td><Badge tone={LEDGER_TYPE[e.type].tone}>{LEDGER_TYPE[e.type].label}</Badge></td>
            <td>{e.memo}</td><td className="text-right font-semibold">{money(e.amountCents)}</td><td className="text-right">{money(e.availableAfter)}</td>
          </tr>
        ))}
      </Table>
      <Pager base="/admin/money" page={list.page} pages={list.pages} params={{ q, type }} />
    </>
  );
}
