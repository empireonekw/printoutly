import { db } from "@/lib/db";
import { adminProduct } from "@/app/actions/admin";
import ProductThumb from "@/components/ProductThumb";
import { cx, statusColor, statusLabel, usd } from "@/lib/utils";
export const metadata = { title: "Seller products" };
export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const products = await db.product.findMany({ where: q ? { title: { contains: q } } : {}, include: { blueprint: true, user: true, store: true }, orderBy: { updatedAt: "desc" } });
  return (
    <div>
      <h1 className="page-title">Seller products</h1><p className="mt-1 text-ink-soft">Review and moderate products created by sellers.</p>
      <form className="mt-5"><input name="q" defaultValue={q} placeholder="Search products" className="input max-w-sm" /></form>
      <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {products.map((p) => (
          <div key={p.id} className="card overflow-hidden">
            <ProductThumb product={p} />
            <div className="space-y-1 p-3 text-sm"><p className="truncate font-semibold">{p.title}</p><p className="truncate text-xs text-ink-muted">{p.user.name} · {p.store.name}</p>
              <div className="flex items-center justify-between"><span>{usd(p.retailPrice)}</span><span className={cx("badge", statusColor[p.status])}>{statusLabel(p.status)}</span></div>
              <form action={adminProduct}><input type="hidden" name="id" value={p.id} />{p.status === "PUBLISHED" ? <><input type="hidden" name="action" value="takedown" /><button className="btn-outline btn-sm w-full text-red-600">Take down</button></> : <><input type="hidden" name="action" value="restore" /><button className="btn-outline btn-sm w-full">Publish</button></>}</form></div>
          </div>
        ))}
      </div>
    </div>
  );
}
