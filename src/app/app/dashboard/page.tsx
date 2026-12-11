import { CircleCheck, Flame, Lightbulb, Shirt } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser, activeStore } from "@/lib/auth";
import { bulkPublish } from "@/app/actions/seller";
import ProductThumb from "@/components/ProductThumb";
import { usd, img } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const { store } = await activeStore(user.id);
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const [needAction, publishedWeek, drafts, orders30, totalProducts] = await Promise.all([
    db.order.count({ where: { sellerId: user.id, status: { in: ["ON_HOLD", "PAYMENT_NOT_RECEIVED"] } } }),
    db.product.count({ where: { userId: user.id, status: "PUBLISHED", updatedAt: { gte: weekAgo } } }),
    db.product.findMany({ where: { userId: user.id, storeId: store?.id, status: { in: ["DRAFT", "UNPUBLISHED"] } }, include: { blueprint: true }, take: 6 }),
    db.order.findMany({ where: { sellerId: user.id, status: { not: "CANCELED" }, createdAt: { gte: new Date(Date.now() - 30 * 86400000) } } }),
    db.product.count({ where: { userId: user.id } }),
  ]);
  const revenue = orders30.reduce((s, o) => s + o.retailTotal, 0);
  const profit = orders30.reduce((s, o) => s + o.retailTotal - o.productionCost - o.shippingCost, 0);
  const goal = 3;
  const progress = Math.min(goal, publishedWeek);
  return (
    <div className="space-y-10">
      <section>
        <h1 className="page-title">Weekly overview</h1>
        <div className="card mt-5 grid divide-y divide-ink/10 md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="p-5"><p className="text-sm"><CircleCheck className="mr-2 inline h-4 w-4 align-[-3px]" /><b className="text-lg">{needAction}</b> orders requiring action</p><Link href="/app/orders?status=ON_HOLD" className="btn-outline btn-sm mt-3">View orders</Link></div>
          <div className="p-5"><p className="text-sm"><Shirt className="mr-2 inline h-4 w-4 align-[-3px]" /><b className="text-lg">{publishedWeek}</b> products published in the last 7 days</p><p className="mt-2 text-xs text-ink-muted"><Lightbulb className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />Publish 10 to 12 products a week to boost your chances of a first sale.</p></div>
          <div className="p-5"><p className="text-sm"><Flame className="mr-2 inline h-4 w-4 align-[-3px]" /><b className="text-lg">{publishedWeek >= goal ? 1 : 0}</b> weekly streak</p><p className="mt-2 text-xs text-ink-muted">Complete at least one qualifying action every week to keep your streak.</p></div>
        </div>
      </section>

      <section>
        <h2 className="page-title">Growth plan</h2>
        <div className="card mt-5 p-6">
          <div className="flex items-start justify-between gap-6">
            <div>
              <p className="text-sm text-ink-soft">This week&apos;s goal <span className="badge ml-1 bg-cream-dark">{7 - new Date().getDay()} days left</span></p>
              <h3 className="mt-2 text-3xl font-black">Publish {goal} products</h3>
              <p className="mt-1 text-sm text-ink-soft">Publish your products to start selling and build momentum.</p>
            </div>
            <div className="grid h-20 w-20 flex-none place-items-center rounded-full border-4 border-cream-dark text-center"><span><b className="text-2xl">{progress}</b><br /><span className="text-xs">of {goal}</span></span></div>
          </div>
          <form action={bulkPublish}>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <p className="text-sm">{drafts.length ? `You have ${drafts.length} products ready to publish!` : "Create a product to get started."}</p>
              <div className="ml-auto flex gap-2">
                <Link href="/app/catalog" className="btn-outline">+ Create new</Link>
                {drafts.length > 0 && <button className="btn-mint">Publish {Math.min(goal, drafts.length)} products</button>}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              {drafts.slice(0, goal).map((p) => (
                <label key={p.id} className="relative w-28 cursor-pointer">
                  <input type="checkbox" name="ids" value={p.id} defaultChecked className="absolute left-1 top-1 z-10 h-4 w-4 accent-ink" />
                  <ProductThumb product={p} className="w-28 rounded" />
                  <p className="mt-1 truncate text-xs">{p.title}</p>
                </label>
              ))}
            </div>
          </form>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {[["Revenue (30d)", usd(revenue)], ["Profit (30d)", usd(profit)], ["Orders (30d)", String(orders30.length)], ["Products", String(totalProducts)]].map(([l, v]) => (
          <div key={l} className="card p-5"><p className="text-sm text-ink-muted">{l}</p><p className="mt-1 font-display text-3xl font-black">{v}</p></div>
        ))}
      </section>

      <section>
        <h2 className="text-2xl font-black">News, offers, trends and more</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="overflow-hidden rounded-lg bg-surface md:flex">
            <img alt="" src={img("1576566588028-4147f3842f27", 500)} className="h-48 w-full object-cover md:w-48" />
            <div className="p-5"><span className="badge bg-sky text-forest text-forest">New</span><h3 className="mt-2 text-lg font-black">Make your listings pop</h3><p className="mt-1 text-sm text-ink-soft">Use lifestyle mockups and multiple colors to improve click-through on Etsy.</p><Link href="/app/catalog" className="btn-outline btn-sm mt-3">Try it now</Link></div>
          </div>
          <div className="overflow-hidden rounded-lg bg-surface md:flex">
            <img alt="" src={img("1513519245088-0e12902e5a38", 500)} className="h-48 w-full object-cover md:w-48" />
            <div className="p-5"><span className="badge bg-mint-light">Trend</span><h3 className="mt-2 text-lg font-black">Wall art is trending</h3><p className="mt-1 text-sm text-ink-soft">Posters and canvas are seeing more holiday searches this week.</p><Link href="/app/catalog?group=Home+and+Living" className="btn-outline btn-sm mt-3">Explore wall art</Link></div>
          </div>
        </div>
      </section>
    </div>
  );
}
