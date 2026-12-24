import Link from "next/link";
import { Logo } from "@/components/ui";
import { catalogUrl, categoriesOf, DEPARTMENTS, inDepartment } from "@/lib/departments";

// Shops with a working connection link somewhere. The rest are plain text marked "Soon":
// once one works, move it from SOON to LIVE.
const LIVE = ["Etsy", "Shopify", "WooCommerce"];
const SOON = ["TikTok Shop", "Amazon", "eBay", "PrestaShop", "BigCommerce", "Wix", "Squarespace", "Printoutly MCP", "Printoutly API", "Printoutly Pop-Up Store", "Shutterstock"];

export default function SiteFooter({ items, signedIn, banner = true }) {
  // Built from the catalog, so a category never links to an empty page.
  const columns = DEPARTMENTS.map((d) => ({
    title: d.label,
    href: catalogUrl("/browse", { d: d.id }),
    links: categoriesOf(inDepartment(items, d.id)).map((c) => [c, catalogUrl("/browse", { d: d.id, c })]),
  })).filter((c) => c.links.length);
  const connectHref = signedIn ? "/stores" : "/resources/connect-your-store";
  columns.push({ title: "Connect", links: [...LIVE.map((n) => [n, connectHref]), ...SOON.map((n) => [n])] }, {
    title: "Printoutly",
    links: [
      ["Full catalog", "/browse"], ["New arrivals", catalogUrl("/browse", { f: "new" })], ["How Printoutly works", "/how-it-works"], ["Print on demand 101", "/print-on-demand"], ["Resource center", "/resources"], ["Pricing", "/#pricing"],
      ...(signedIn ? [["Dashboard", "/overview"], ["Orders", "/orders"], ["Billing", "/billing"]] : [["Log in", "/login"], ["Open a shop", "/register"]]),
    ],
  });
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        {/* Off on the homepage, which already ends with its own "Start designing" banner. */}
        {banner && (
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/25 pb-10">
            <p className="max-w-[16ch] text-[clamp(2rem,4vw,3.2rem)] leading-[1.05] font-bold tracking-tight">Make something people keep.</p>
            <Link href={signedIn ? "/products/new" : "/register"} className="btn btn-lg bg-marigold text-ink hover:bg-white">Start designing</Link>
          </div>
        )}
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {columns.map((c) => (
            <div key={c.title}>
              <h2 className="text-base tracking-normal">{c.href ? <Link href={c.href} className="underline-offset-4 hover:underline">{c.title}</Link> : c.title}</h2>
              <ul className="mt-3">
                {c.links.map(([label, href]) => (
                  <li key={label}>
                    {href
                      ? <Link href={href} className="inline-block py-1 text-white/75 underline-offset-4 hover:text-white hover:underline">{label}</Link>
                      : <span className="inline-block py-1 text-white/75">{label} <span className="ml-0.5 text-xs text-white/50">soon</span></span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/25 pt-8">
          <Logo />
          <p className="text-sm text-white/75">Print on demand for independent shops.</p>
        </div>
      </div>
    </footer>
  );
}
