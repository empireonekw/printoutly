import ThemeToggle from "@/components/ThemeToggle";
import { ArrowLeftRight, ExternalLink, Factory, LayoutDashboard, LayoutGrid, LogOut, Plug, Settings, Store, Tag, Truck, Users } from "lucide-react";
import Link from "next/link";
import { PRIVATE } from "@/lib/seo";
import Logo from "@/components/Logo";
import NavLink from "@/components/NavLink";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";

export const metadata = PRIVATE;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["ADMIN"]);
  const items: [string, React.ReactNode, string][] = [["/admin", <LayoutDashboard key="i" />, "Overview"], ["/admin/users", <Users key="i" />, "Users"], ["/admin/catalog", <LayoutGrid key="i" />, "Catalog"], ["/admin/providers", <Factory key="i" />, "Print providers"], ["/admin/orders", <Truck key="i" />, "Orders"], ["/admin/products", <Tag key="i" />, "Seller products"], ["/admin/stores", <Store key="i" />, "Stores"], ["/admin/transactions", <ArrowLeftRight key="i" />, "Transactions"], ["/admin/integrations", <Plug key="i" />, "Integrations"], ["/admin/settings", <Settings key="i" />, "Settings"]];
  return (
    <div className="flex min-h-screen bg-cream">
      <aside className="sticky top-0 hidden h-screen w-60 flex-none flex-col bg-forest px-3 py-5 md:flex">
        <Logo href="/admin" light className="px-2" />
        <span className="mx-2 mt-2 w-fit rounded bg-white/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-mint">Admin</span>
        <nav className="mt-6 space-y-0.5">{items.map(([h, i, l]) => <NavLink key={h} href={h} icon={i} dark exact={h === "/admin"}>{l}</NavLink>)}</nav>
        <div className="mt-auto space-y-1 border-t border-white/10 pt-3">
          <Link href="/app/dashboard" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-white/70 hover:bg-white/5"><ExternalLink className="h-4 w-4" />Seller view</Link>
          <p className="truncate px-3 text-xs text-white/50">{user.email}</p>
          <ThemeToggle withLabel variant="onDark" />
          <form action={logout}><button className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-white/70 hover:bg-white/5"><LogOut className="h-4 w-4" />Log out</button></form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex gap-2 overflow-x-auto bg-forest px-4 py-3 md:hidden">{items.map(([h, , l]) => <Link key={h} href={h} className="whitespace-nowrap text-sm text-white/80">{l}</Link>)}</div>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
