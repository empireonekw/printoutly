import ThemeToggle from "@/components/ThemeToggle";
import Link from "next/link";
import { PRIVATE } from "@/lib/seo";
import Logo from "@/components/Logo";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
export const metadata = PRIVATE;

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b border-ink/10 bg-surface">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-6">
          <Logo href="/account" />
          <nav className="flex gap-4 text-sm"><Link href="/account">My orders</Link><Link href="/account/profile">Profile</Link></nav>
          <div className="ml-auto flex items-center gap-3 text-sm"><span className="hidden text-ink-muted sm:inline">{user.email}</span>
            {user.role !== "CUSTOMER" && <Link href={user.role === "ADMIN" ? "/admin" : "/app/dashboard"} className="btn-outline btn-sm">Dashboard</Link>}
            <ThemeToggle />
            <form action={logout}><button className="btn-ghost btn-sm">Log out</button></form></div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}
