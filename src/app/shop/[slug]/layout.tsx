import ThemeToggle from "@/components/ThemeToggle";
import { CircleUser, Menu, Search, ShoppingBag, Truck, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import CartProvider, { CartCount } from "@/components/CartProvider";
import { parse } from "@/lib/utils";

export default async function ShopLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await db.store.findUnique({ where: { slug } });
  if (!store || store.channel !== "POPUP") notFound();
  const [user, cats] = await Promise.all([
    getUser(),
    db.category.findMany({ where: { blueprints: { some: { products: { some: { storeId: store.id, status: "PUBLISHED" } } } } }, orderBy: { name: "asc" } }),
  ]);
  const brand = parse<{ branding?: { color?: string; tagline?: string } }>(store.settings, {}).branding;
  const color = brand?.color || "#1d2b22";
  const tagline = brand?.tagline || "Original designs, printed on demand just for you.";
  const home = `/shop/${slug}`;
  const nav = cats.slice(0, 5).map((c) => ({ label: c.name, href: `${home}?cat=${c.slug}#shop` }));
  const perks = [
    { icon: Truck, text: "Free shipping on orders over $75" },
    { icon: Sparkles, text: "Printed on demand just for you" },
    { icon: RotateCcw, text: "Easy returns on misprints" },
  ];

  return (
    <CartProvider slug={slug}>
      <div className="shop-root min-h-screen bg-surface text-ink" style={{ ["--brand-base" as string]: color }}>
        <div className="bg-[var(--brand)] text-white">
          <div className="mx-auto flex h-10 max-w-7xl items-center justify-center gap-10 overflow-hidden px-6 text-xs font-medium">
            {perks.map(({ icon: I, text }, i) => (
              <span key={text} className={`items-center gap-2 whitespace-nowrap ${i === 0 ? "flex" : "hidden md:flex"}`}><I className="h-3.5 w-3.5" />{text}</span>
            ))}
          </div>
        </div>

        <header className="sticky top-0 z-40 border-b border-ink/10 bg-surface/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-5 sm:px-6 md:gap-8">
            <details className="relative md:hidden">
              <summary className="list-none" aria-label="Open menu"><Menu className="h-6 w-6" /></summary>
              <div className="absolute left-0 top-10 w-56 rounded-xl bg-surface p-2 shadow-xl ring-1 ring-ink/10">
                <Link href={`${home}#shop`} className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-cream">Shop all</Link>
                {nav.map((n) => <Link key={n.href} href={n.href} className="block rounded-lg px-3 py-2 text-sm hover:bg-cream">{n.label}</Link>)}
                <Link href={`${home}#about`} className="block rounded-lg px-3 py-2 text-sm hover:bg-cream">About</Link>
              </div>
            </details>
            <Link href={home} className="min-w-0 truncate font-display text-xl font-black tracking-tight sm:text-2xl">{store.name}</Link>
            <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
              <Link href={`${home}#shop`} className="hover:text-[var(--brand)]">Shop all</Link>
              {nav.map((n) => <Link key={n.href} href={n.href} className="hover:text-[var(--brand)]">{n.label}</Link>)}
              <Link href={`${home}#about`} className="hover:text-[var(--brand)]">About</Link>
            </nav>
            <div className="ml-auto flex flex-none items-center gap-4 sm:gap-5">
              <Link href={`${home}#shop`} aria-label="Search products" className="hover:text-[var(--brand)]"><Search className="h-5 w-5" /></Link>
              <Link href={user ? (user.role === "CUSTOMER" ? "/account" : "/app/dashboard") : `/login?next=${home}`} aria-label={user ? "My account" : "Sign in"} className="hover:text-[var(--brand)]"><CircleUser className="h-5 w-5" /></Link>
              <ThemeToggle className="-mx-2 hidden sm:inline-flex" />
              <Link href={`${home}/cart`} aria-label="Cart" className="relative hover:text-[var(--brand)]">
                <ShoppingBag className="h-5 w-5" />
                <span className="absolute -right-2.5 -top-2"><CartCount /></span>
              </Link>
            </div>
          </div>
        </header>

        {children}

        <footer className="mt-24 bg-[#141a16] text-white/70">
          <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-4">
            <div className="md:col-span-2">
              <p className="font-display text-2xl font-black text-white">{store.name}</p>
              <p className="mt-3 max-w-sm text-sm leading-relaxed">{tagline}</p>
              <p className="mt-6 max-w-sm text-sm leading-relaxed">Every item is made to order when you buy it, which means less waste and a design that&apos;s printed just for you.</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Shop</p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link href={`${home}#shop`} className="hover:text-white">All products</Link></li>
                {cats.map((c) => <li key={c.id}><Link href={`${home}?cat=${c.slug}#shop`} className="hover:text-white">{c.name}</Link></li>)}
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Help</p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link href={`${home}#faq`} className="hover:text-white">Shipping</Link></li>
                <li><Link href={`${home}#faq`} className="hover:text-white">Returns</Link></li>
                <li><Link href={`${home}#faq`} className="hover:text-white">FAQ</Link></li>
                <li><Link href={`${home}/cart`} className="hover:text-white">Your cart</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/10">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-xs">
              <p>&copy; {new Date().getFullYear()} {store.name}. All rights reserved.</p>
              <p>Powered by <Link href="/" className="underline hover:text-white">Printoutly</Link></p>
            </div>
          </div>
        </footer>
      </div>
    </CartProvider>
  );
}

