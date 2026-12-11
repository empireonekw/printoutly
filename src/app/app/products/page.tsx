import { CircleCheck, Copy, ExternalLink, EyeOff, PenLine, Pencil, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser, activeStore } from "@/lib/auth";
import { productAction } from "@/app/actions/seller";
import ProductThumb from "@/components/ProductThumb";
import { cx, fmtDate, parse, statusColor, statusLabel, usd } from "@/lib/utils";

export const metadata = { title: "My products" };
const TABS = [["All", ""], ["Published", "PUBLISHED"], ["Drafts", "DRAFT"], ["Unpublished", "UNPUBLISHED"], ["Personalizable", "PERSONAL"], ["To be removed", "REMOVED"]];

export default async function Products({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const { store } = await activeStore(user.id);
  const sp = await searchParams;
  const tab = sp.tab ?? "";
  const where: Record<string, unknown> = { userId: user.id, storeId: store?.id };
  if (tab === "PERSONAL") where.personalizable = true;
  else if (tab) where.status = tab;
  else where.status = { not: "REMOVED" };
  if (sp.q) where.title = { contains: sp.q };
  if (sp.provider) where.providerId = sp.provider;
  const orderBy = sp.sort === "title" ? { title: "asc" as const } : sp.sort === "price" ? { retailPrice: "desc" as const } : { updatedAt: "desc" as const };
  const [products, providers] = await Promise.all([
    db.product.findMany({ where, orderBy, include: { blueprint: true, provider: true, _count: { select: { orderItems: true } } } }),
    db.printProvider.findMany({ where: { products: { some: { userId: user.id } } } }),
  ]);
  const qs = (o: Record<string, string>) => "?" + new URLSearchParams({ ...sp, ...o }).toString();
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="page-title mr-auto">My Products</h1>
        {store?.channel === "POPUP" && <a href={`/shop/${store.slug}`} target="_blank" className="btn-outline gap-2">Visit store <ExternalLink className="h-4 w-4" /></a>}
        <Link href="/app/orders/new" className="btn-outline">Create order</Link>
        <Link href="/app/catalog" className="btn-mint">+ Create product</Link>
      </div>
      {sp.published && <p className="mt-4 flex items-center gap-2 rounded-md bg-mint-light px-4 py-3 text-sm"><CircleCheck className="h-4 w-4" />Product published to <b>{store?.name}</b>.</p>}
      <div className="mt-6 flex gap-5 overflow-x-auto border-b border-ink/10">
        {TABS.map(([l, v]) => <Link key={l} href={qs({ tab: v })} className={tab === v ? "tab-active" : "tab"}>{l}</Link>)}
      </div>
      <form className="mt-5 grid gap-3 md:grid-cols-[1fr_200px_180px_auto]">
        <input type="hidden" name="tab" value={tab} />
        <input name="q" defaultValue={sp.q} placeholder="Search" className="input bg-cream-dark/50" />
        <select name="provider" defaultValue={sp.provider ?? ""} className="input"><option value="">Print provider</option>{providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select name="sort" defaultValue={sp.sort ?? ""} className="input"><option value="">Recently updated</option><option value="title">Title A to Z</option><option value="price">Highest price</option></select>
        <button className="btn-outline">Apply</button>
      </form>
      <div className="card mt-5 overflow-x-auto">
        <table className="tbl">
          <thead><tr><th>Product</th><th>Inventory</th><th>Price</th><th>Sales</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="flex items-center gap-4">
                    <Link href={`/app/products/${p.id}`}><ProductThumb product={p} className="h-16 w-16 flex-none rounded" /></Link>
                    <div className="min-w-0">
                      <Link href={`/app/products/${p.id}`} className="font-semibold underline-offset-2 hover:underline">{p.title}</Link>
                      <p className="text-xs text-ink-muted">{p.provider.name} · {p.blueprint.brand}</p>
                      <p className="text-xs text-ink-muted">{parse<string[]>(p.sizes, []).length} sizes · {parse<string[]>(p.colors, []).length} colors · Updated {fmtDate(p.updatedAt)}</p>
                      {p.personalizable && <span className="badge mt-1 inline-flex items-center gap-1 border border-ink/15"><PenLine className="h-3 w-3" />Personalizable</span>}
                    </div>
                  </div>
                </td>
                <td>All in stock</td>
                <td>{usd(p.retailPrice)}</td>
                <td className="font-semibold underline">{p._count.orderItems}</td>
                <td><span className={cx("badge inline-flex items-center gap-1.5", statusColor[p.status])}><span className="h-1.5 w-1.5 rounded-full bg-current" />{statusLabel(p.status)}</span></td>
                <td>
                  <div className="flex justify-end gap-1">
                    <Link title="Edit design" href={`/editor/${p.blueprintId}?product=${p.id}`} className="btn-ghost btn-sm"><Pencil className="h-4 w-4" /></Link>
                    {([["duplicate", <Copy key="i" className="h-4 w-4" />, "Duplicate"], [p.status === "PUBLISHED" ? "unpublish" : "publish", p.status === "PUBLISHED" ? <EyeOff key="i" className="h-4 w-4" /> : <Upload key="i" className="h-4 w-4" />, p.status === "PUBLISHED" ? "Unpublish" : "Publish"], ["delete", <Trash2 key="i" className="h-4 w-4" />, "Delete"]] as [string, React.ReactNode, string][]).map(([a, icon, t]) => (
                      <form key={a} action={productAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="action" value={a} /><button title={t} className="btn-ghost btn-sm">{icon}</button></form>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
            {!products.length && <tr><td colSpan={6} className="py-16 text-center text-ink-muted">No products yet. <Link href="/app/catalog" className="font-semibold underline">Create your first product</Link></td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
