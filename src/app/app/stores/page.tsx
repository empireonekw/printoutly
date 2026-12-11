import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { channelsReady } from "@/lib/config";
import { createStore, deleteStore, disconnectStore } from "@/app/actions/seller";
import ChannelMark from "@/components/ChannelMark";

export const metadata = { title: "Stores" };

const LABEL: Record<string, string> = { POPUP: "Pop-up Store", ETSY: "Etsy", SHOPIFY: "Shopify", WOOCOMMERCE: "WooCommerce", MANUAL: "Manual orders" };
const MESSAGES: Record<string, [string, string]> = {
  "connected:etsy": ["bg-mint-light", "Your Etsy shop is connected. You can now publish products to it."],
  "connected:shopify": ["bg-mint-light", "Your Shopify store is connected. You can now publish products to it."],
  "connected:woocommerce": ["bg-mint-light", "Approved in WooCommerce. Your store will appear below in a moment. Refresh if you don't see it yet."],
  "error:canceled": ["bg-amber-50 text-amber-900", "Connection canceled. You can try again any time."],
  "error:failed": ["bg-red-50 text-red-700", "We couldn't finish connecting your store. Please try again."],
  "error:shopify_address": ["bg-red-50 text-red-700", "Enter your Shopify store address, like mystore.myshopify.com"],
  "error:woo_address": ["bg-red-50 text-red-700", "Enter your website address, like www.mystore.com"],
  "error:etsy_unavailable": ["bg-amber-50 text-amber-900", "Etsy connection is coming soon."],
  "error:shopify_unavailable": ["bg-amber-50 text-amber-900", "Shopify connection is coming soon."],
};

export default async function Stores({ searchParams }: { searchParams: Promise<{ connected?: string; error?: string }> }) {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const sp = await searchParams;
  const ready = await channelsReady();
  const stores = await db.store.findMany({ where: { userId: user.id }, include: { _count: { select: { products: true, orders: true } } }, orderBy: { createdAt: "asc" } });
  const msg = sp.connected ? MESSAGES[`connected:${sp.connected}`] : sp.error ? MESSAGES[`error:${sp.error}`] : null;
  const isAdmin = user.role === "ADMIN";
  const soon = (setupKey: string) => (
    <div className="mt-auto pt-4">
      <button disabled className="btn-outline w-full">Coming soon</button>
      {isAdmin && <Link href="/admin/integrations" className="mt-2 block text-center text-xs underline">Owner: turn on in Admin, Integrations ({setupKey})</Link>}
    </div>
  );
  const reconnect: Record<string, string> = { ETSY: "/api/integrations/etsy/connect" };

  return (
    <div>
      <h1 className="page-title">My stores</h1>
      <p className="mt-1 text-ink-soft">Connect where you sell. You&apos;ll log in on that site and click <b>Allow</b>. No technical setup needed.</p>
      {msg && <p className={`mt-4 rounded-md px-4 py-3 text-sm ${msg[0]}`}>{msg[1]}</p>}

      <div className="mt-6 space-y-3">
        {stores.map((s) => (
          <div key={s.id} className="card flex flex-wrap items-center gap-4 p-5">
            <ChannelMark channel={s.channel} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{s.name}</p>
              <p className="text-sm text-ink-muted">{LABEL[s.channel] ?? s.channel} · {s._count.products} products · {s._count.orders} orders</p>
            </div>
            <span className={`badge ${s.connected ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{s.connected ? "Connected" : "Disconnected"}</span>
            {s.channel === "POPUP" && <a href={`/shop/${s.slug}`} target="_blank" className="btn-outline btn-sm gap-1.5">Visit store <ExternalLink className="h-3.5 w-3.5" /></a>}
            {!s.connected && reconnect[s.channel] && (ready.etsy ? <a href={reconnect[s.channel]} className="btn-primary btn-sm">Reconnect</a> : <span className="text-xs text-ink-muted">Reconnect coming soon</span>)}
            {s.connected && !["POPUP", "MANUAL"].includes(s.channel) && <form action={disconnectStore}><input type="hidden" name="id" value={s.id} /><button className="btn-outline btn-sm">Disconnect</button></form>}
            {stores.length > 1 && <form action={deleteStore}><input type="hidden" name="id" value={s.id} /><button className="btn-ghost btn-sm text-red-600">Delete</button></form>}
          </div>
        ))}
      </div>

      <h2 className="mt-12 text-2xl font-black">Connect a sales channel</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* Etsy */}
        <div className="card flex flex-col p-6">
          <div className="flex items-center gap-3"><ChannelMark channel="ETSY" /><div><h3 className="text-lg font-black">Etsy</h3><p className="text-xs text-ink-muted">Most popular for print on demand</p></div></div>
          <p className="mt-3 text-sm text-ink-soft">Log in to Etsy and click Allow. Products publish as listings and orders come in automatically.</p>
          {ready.etsy ? <a href="/api/integrations/etsy/connect" className="btn-primary mt-auto w-full" style={{ marginTop: "1rem" }}>Connect with Etsy</a> : soon("Etsy")}
        </div>
        {/* Shopify */}
        <div className="card flex flex-col p-6">
          <div className="flex items-center gap-3"><ChannelMark channel="SHOPIFY" /><div><h3 className="text-lg font-black">Shopify</h3><p className="text-xs text-ink-muted">Your own branded store</p></div></div>
          <p className="mt-3 text-sm text-ink-soft">Type your store address, log in to Shopify and click Install.</p>
          {ready.shopify ? (
            <form action="/api/integrations/shopify/connect" method="get" className="mt-auto space-y-2 pt-4">
              <input name="shop" required placeholder="mystore.myshopify.com" className="input" />
              <button className="btn-primary w-full">Connect with Shopify</button>
            </form>
          ) : soon("Shopify")}
        </div>
        {/* WooCommerce */}
        <div className="card flex flex-col p-6">
          <div className="flex items-center gap-3"><ChannelMark channel="WOOCOMMERCE" /><div><h3 className="text-lg font-black">WooCommerce</h3><p className="text-xs text-ink-muted">For WordPress websites</p></div></div>
          <p className="mt-3 text-sm text-ink-soft">Type your website address, log in to WordPress and click Approve.</p>
          <form action="/api/integrations/woocommerce/connect" method="get" className="mt-auto space-y-2 pt-4">
            <input name="site" required placeholder="www.mystore.com" className="input" />
            <button className="btn-primary w-full">Connect with WooCommerce</button>
          </form>
        </div>
        {/* Pop-up */}
        <form action={createStore} className="card flex flex-col p-6">
          <input type="hidden" name="channel" value="POPUP" />
          <div className="flex items-center gap-3"><ChannelMark channel="POPUP" /><div><h3 className="text-lg font-black">Pop-up Store</h3><p className="text-xs text-ink-muted">Free · ready in 1 second</p></div></div>
          <p className="mt-3 text-sm text-ink-soft">A free online store hosted by Printoutly. Nothing to connect.</p>
          <div className="mt-auto space-y-2 pt-4"><input name="name" placeholder="Store name" className="input" /><button className="btn-primary w-full">Create store</button></div>
        </form>
        {/* Manual */}
        <form action={createStore} className="card flex flex-col p-6">
          <input type="hidden" name="channel" value="MANUAL" />
          <div className="flex items-center gap-3"><ChannelMark channel="MANUAL" /><div><h3 className="text-lg font-black">Manual orders</h3><p className="text-xs text-ink-muted">Sell anywhere</p></div></div>
          <p className="mt-3 text-sm text-ink-soft">Sell on Instagram, WhatsApp or in person, and enter orders yourself.</p>
          <div className="mt-auto space-y-2 pt-4"><input name="name" placeholder="Store name" className="input" /><button className="btn-primary w-full">Create store</button></div>
        </form>
        {/* Coming soon */}
        <div className="card flex flex-col p-6">
          <h3 className="text-lg font-black">More coming soon</h3>
          <div className="mt-4 grid grid-cols-5 gap-3">{["EBAY", "TIKTOK", "AMAZON", "WIX", "SQUARESPACE"].map((c) => <ChannelMark key={c} channel={c} size={44} />)}</div>
          <p className="mt-3 text-sm text-ink-soft">eBay, TikTok Shop, Amazon, Wix and Squarespace.</p>
        </div>
      </div>
    </div>
  );
}
