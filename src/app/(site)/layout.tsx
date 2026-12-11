import ThemeToggle from "@/components/ThemeToggle";
import Link from "next/link";
import Logo from "@/components/Logo";
import { getUser, homeFor } from "@/lib/auth";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <div className="min-h-screen bg-cream">
      <div className="bg-forest px-4 py-2 text-center text-sm font-medium text-white">
        Get up to 20% discount on all products with Printoutly Premium. <Link href="/pricing" className="underline">Get it now</Link>
      </div>
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <Link href="/catalog" className="hover:underline">Catalog</Link>
            <Link href="/#how" className="hover:underline">How it works</Link>
            <Link href="/pricing" className="hover:underline">Pricing</Link>
            <Link href="/#integrations" className="hover:underline">Integrations</Link>
            <Link href="/shop/good-vibes" className="hover:underline">Demo store</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link href={homeFor(user.role)} className="btn-primary">Go to dashboard</Link>
            ) : (
              <>
                <Link href="/login" className="btn-ghost">Log in</Link>
                <Link href="/signup" className="btn-mint">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </header>
      {children}
      <footer className="mt-24 bg-forest text-white/80">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2"><Logo light /><p className="mt-4 max-w-xs text-sm">Create and sell custom products online. No inventory, no upfront costs. We print and ship every order.</p></div>
          {[["Product", [["Catalog", "/catalog"], ["Pricing", "/pricing"], ["Demo store", "/shop/good-vibes"]]],
            ["Sell", [["Etsy integration", "/#integrations"], ["Pop-up store", "/#integrations"], ["Manual orders", "/signup"]]],
            ["Account", [["Log in", "/login"], ["Sign up", "/signup"], ["Customer account", "/signup?as=customer"]]]].map(([h, links]) => (
            <div key={h as string}><h4 className="mb-3 font-semibold text-white">{h as string}</h4>
              <ul className="space-y-2 text-sm">{(links as string[][]).map(([l, href]) => <li key={l}><Link href={href} className="hover:text-white">{l}</Link></li>)}</ul></div>
          ))}
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs">© {new Date().getFullYear()} Printoutly. All rights reserved.</div>
      </footer>
    </div>
  );
}
