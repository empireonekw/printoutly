"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api, Icon, Logo, useToast } from "@/components/ui";
import { money } from "@/lib/format";

const NAV = [
  ["/overview", "Overview", "home"],
  ["/catalog", "Catalog", "grid"],
  ["/products", "Products", "shirt"],
  ["/orders", "Orders", "box"],
  ["/stores", "Stores", "store"],
  ["/billing", "Billing", "wallet"],
];

const ADMIN_NAV = [
  ["/admin", "Overview", "home"],
  ["/admin/users", "Users", "users"],
  ["/orders", "Orders", "box"],
  ["/admin/products", "Products", "shirt"],
  ["/admin/stores", "Stores", "store"],
  ["/admin/catalog", "Catalog", "grid"],
  ["/admin/money", "Money", "wallet"],
];

export default function Shell({ user, available, children }) {
  const path = usePathname();
  const router = useRouter();
  const toast = useToast();
  const nav = user.role === "admin" ? ADMIN_NAV : NAV;
  const active = (href) => path === href || (href !== "/admin" && path.startsWith(`${href}/`));

  async function logout() {
    try {
      await api("auth/logout", "POST");
      router.push("/login");
      router.refresh();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="flex items-center justify-between border-b border-line px-5 py-3 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:items-stretch lg:border-r lg:border-b-0 lg:p-4">
        <div className="lg:contents">
          <Link href="/" aria-label="Printoutly home" className="lg:px-3 lg:pt-2 lg:pb-7"><Logo /></Link>
          <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-line bg-white px-1 pb-[env(safe-area-inset-bottom)] lg:static lg:flex-col lg:justify-start lg:gap-1 lg:border-0 lg:p-0">
            {nav.map(([href, label, icon]) => (
              <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
                className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-ctl text-[11px] font-semibold lg:min-h-10 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-[15px] ${active(href) ? "text-brand lg:bg-brand-tint lg:text-brand-dark" : "text-soft hover:text-ink lg:hover:bg-mist"}`}>
                <Icon name={icon} />{label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 lg:mt-auto lg:block">
          {user.role !== "admin" && (
            <Link href="/billing" className="lg:mb-3 lg:block lg:rounded-tile lg:bg-marigold-tint lg:p-4 lg:hover:bg-marigold">
              <span className="hidden text-sm lg:block">Wallet balance</span>
              <span className="num font-bold lg:text-2xl lg:tracking-tight">{money(available)}</span>
            </Link>
          )}
          <div className="flex items-center justify-between lg:px-3">
            <div className="hidden min-w-0 lg:block">
              <p className="truncate font-semibold">{user.businessName || user.name}</p>
              <p className="truncate text-sm text-soft">{user.role === "admin" ? "Admin" : user.name}</p>
            </div>
            <button onClick={logout} className="btn btn-quiet -mr-2" aria-label="Log out" title="Log out"><Icon name="logout" /></button>
          </div>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-[1280px] px-5 pt-7 pb-28 sm:px-8 lg:pb-14">{children}</main>
    </div>
  );
}
