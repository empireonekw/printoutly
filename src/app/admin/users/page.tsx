import { Check } from "lucide-react";
import { db } from "@/lib/db";
import { updateUser } from "@/app/actions/admin";
import { cx, fmtDate, statusColor, usd } from "@/lib/utils";

export const metadata = { title: "Users" };
export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const sp = await searchParams;
  const users = await db.user.findMany({
    where: { ...(sp.role ? { role: sp.role } : {}), ...(sp.q ? { OR: [{ email: { contains: sp.q } }, { name: { contains: sp.q } }] } : {}) },
    include: { _count: { select: { stores: true, products: true, sellerOrders: true, customerOrders: true } } }, orderBy: { createdAt: "desc" },
  });
  return (
    <div>
      <h1 className="page-title">Users</h1>
      <form className="mt-5 flex flex-wrap gap-3"><input name="q" defaultValue={sp.q} placeholder="Search name or email" className="input max-w-sm" />
        <select name="role" defaultValue={sp.role ?? ""} className="input max-w-44"><option value="">All roles</option><option>SELLER</option><option>CUSTOMER</option><option>ADMIN</option></select><button className="btn-outline">Filter</button></form>
      <div className="card mt-5 overflow-x-auto">
        <table className="tbl">
          <thead><tr><th>User</th><th>Role</th><th>Plan</th><th>Activity</th><th>Wallet</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td><p className="font-semibold">{u.name}</p><p className="text-xs text-ink-muted">{u.email} · joined {fmtDate(u.createdAt)}</p></td>
              <td><form action={updateUser} className="flex gap-1"><input type="hidden" name="id" value={u.id} /><input type="hidden" name="action" value="role" />
                <select name="role" defaultValue={u.role} className="rounded border border-ink/15 bg-surface px-2 py-1 text-xs"><option>SELLER</option><option>CUSTOMER</option><option>ADMIN</option></select><button className="btn-ghost btn-sm" title="Save" aria-label="Save"><Check className="h-4 w-4" /></button></form></td>
              <td><form action={updateUser} className="flex gap-1"><input type="hidden" name="id" value={u.id} /><input type="hidden" name="action" value="plan" />
                <select name="plan" defaultValue={u.plan} className="rounded border border-ink/15 bg-surface px-2 py-1 text-xs"><option>FREE</option><option>PREMIUM</option></select><button className="btn-ghost btn-sm" title="Save" aria-label="Save"><Check className="h-4 w-4" /></button></form></td>
              <td className="text-xs">{u._count.stores} stores · {u._count.products} products<br />{u._count.sellerOrders} sales · {u._count.customerOrders} purchases</td>
              <td><p className="font-semibold">{usd(u.walletBalance)}</p>
                <form action={updateUser} className="mt-1 flex gap-1"><input type="hidden" name="id" value={u.id} /><input type="hidden" name="action" value="wallet" /><input name="amount" placeholder="±$" className="w-16 rounded border border-ink/15 px-2 py-1 text-xs" /><button className="btn-ghost btn-sm">Adjust</button></form></td>
              <td><span className={cx("badge", statusColor[u.status])}>{u.status}</span></td>
              <td><form action={updateUser} className="flex gap-1"><input type="hidden" name="id" value={u.id} />
                {u.status === "ACTIVE" ? <><input type="hidden" name="action" value="suspend" /><button className="btn-outline btn-sm">Suspend</button></> : <><input type="hidden" name="action" value="activate" /><button className="btn-outline btn-sm">Activate</button></>}</form></td>
            </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
