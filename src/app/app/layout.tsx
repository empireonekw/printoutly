import ThemeToggle from "@/components/ThemeToggle";
import { ChevronsUpDown, CircleUser, Crown, ExternalLink, Images, LayoutDashboard, LayoutGrid, LogOut, Plus, Settings, ShieldCheck, Store, Tag, TrendingUp, Truck, Wallet } from "lucide-react";
import Link from "next/link";
import { PRIVATE } from "@/lib/seo";
import Logo from "@/components/Logo";
import ChannelMark from "@/components/ChannelMark";
import NavLink from "@/components/NavLink";
import { requireUser, activeStore } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { switchStore, upgradePlan } from "@/app/actions/seller";
import { usd } from "@/lib/utils";


export const metadata = PRIVATE;

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["SELLER", "ADMIN"]);
  const { store, stores } = await activeStore(user.id);
  return (
    <div className="flex min-h-screen flex-col">
      {user.plan !== "PREMIUM" && (
        <div className="flex items-center justify-center gap-2 bg-forest px-4 py-2 text-sm font-medium text-white">
          Get up to 20% discount on all products with Printoutly Premium.
          <form action={upgradePlan}><button className="underline">Get it now</button></form>
        </div>
      )}
      <div className="flex flex-1">
        <aside className="sticky top-0 hidden h-screen w-60 flex-none flex-col bg-cream-side px-3 py-5 md:flex">
          <Logo href="/app/dashboard" className="px-2" />
          <details className="group relative mt-6">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md bg-surface px-3 py-2.5 text-sm font-semibold shadow-sm">
              <ChannelMark channel={store?.channel ?? "POPUP"} size={22} /><span className="truncate">{store?.name ?? "No store"}</span><ChevronsUpDown className="ml-auto h-4 w-4 flex-none opacity-60" />
            </summary>
            <div className="absolute left-0 right-0 z-40 mt-1 rounded-md bg-surface p-1 shadow-xl">
              {stores.map((s) => (
                <form key={s.id} action={switchStore}><input type="hidden" name="storeId" value={s.id} />
                  <button className={`flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm hover:bg-cream ${s.id === store?.id ? "font-semibold" : ""}`}>
                    <ChannelMark channel={s.channel} size={20} /><span className="truncate">{s.name}</span>{!s.connected && <span className="ml-auto text-[10px] text-amber-700">disconnected</span>}
                  </button>
                </form>
              ))}
              <Link href="/app/stores" className="block rounded px-3 py-2 text-sm font-semibold text-ink hover:bg-cream"><span className="flex items-center gap-2"><Plus className="h-4 w-4" />Add or manage stores</span></Link>
            </div>
          </details>
          <nav className="mt-5 space-y-0.5">
            <NavLink href="/app/dashboard" icon={<LayoutDashboard />}>Dashboard</NavLink>
            <NavLink href="/app/catalog" icon={<LayoutGrid />}>Catalog</NavLink>
            <NavLink href="/app/products" icon={<Tag />}>My products</NavLink>
            <NavLink href="/app/orders" icon={<Truck />}>Orders</NavLink>
            <NavLink href="/app/stores" icon={<Store />}>Stores</NavLink>
            <NavLink href="/app/settings" icon={<Settings />}>Settings</NavLink>
            <p className="px-3 pb-1 pt-4 text-xs text-ink-muted">More</p>
            <NavLink href="/app/insights" icon={<TrendingUp />}>Insights</NavLink>
            <NavLink href="/app/library" icon={<Images />}>My library</NavLink>
            {store?.channel === "POPUP" && <a href={`/shop/${store.slug}`} target="_blank" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-cream-dark/50"><ExternalLink className="h-4 w-4 opacity-80" />Visit store</a>}
          </nav>
          <div className="mt-auto space-y-0.5 border-t border-ink/10 pt-3">
            <div className="flex items-center justify-between px-3 py-1 text-xs text-ink-muted">Account
              {user.plan === "PREMIUM" ? <span className="badge bg-mint text-forest">Premium</span>
                : <form action={upgradePlan}><button className="rounded bg-surface px-2 py-1 text-xs font-bold text-ink shadow-sm"><span className="flex items-center gap-1"><Crown className="h-3.5 w-3.5" />Upgrade</span></button></form>}
            </div>
            <NavLink href="/app/wallet" icon={<Wallet />}>Wallet <span className="ml-auto text-xs text-ink-muted">{usd(user.walletBalance)}</span></NavLink>
            <NavLink href="/app/account" icon={<CircleUser />}><span className="leading-tight">Account &amp; Help<br /><span className="text-xs text-ink-muted">{user.email.length > 22 ? user.email.slice(0, 20) + "…" : user.email}</span></span></NavLink>
            {user.role === "ADMIN" && <NavLink href="/admin" icon={<ShieldCheck />}>Admin panel</NavLink>}
            <ThemeToggle withLabel />
            <form action={logout}><button className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-cream-dark/50"><LogOut className="h-4 w-4 opacity-80" />Log out</button></form>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between border-b border-ink/10 bg-cream-side px-4 py-3 md:hidden">
            <Logo href="/app/dashboard" />
            <ThemeToggle className="ml-auto mr-2" />
            <details className="relative"><summary className="btn-outline btn-sm list-none">Menu</summary>
              <div className="absolute right-0 z-40 mt-2 w-48 space-y-1 rounded-md bg-surface p-2 shadow-xl text-sm">
                {[["Dashboard", "/app/dashboard"], ["Catalog", "/app/catalog"], ["My products", "/app/products"], ["Orders", "/app/orders"], ["Stores", "/app/stores"], ["Settings", "/app/settings"], ["Wallet", "/app/wallet"], ["Account", "/app/account"]].map(([l, h]) => <Link key={h} href={h} className="block rounded px-3 py-2 hover:bg-cream">{l}</Link>)}
              </div>
            </details>
          </div>
          <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
