import Link from "next/link";
import Mockup from "@/components/Mockup";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { templateLayers } from "@/lib/design";

export const WRAP = "mx-auto max-w-7xl px-5 sm:px-8";
export const H1 = "text-[clamp(2.6rem,5.6vw,4.8rem)] leading-[0.98] font-extrabold tracking-[-0.04em]";
export const H2 = "text-[clamp(2rem,4vw,3.2rem)]";

export function SitePage({ site, children }) {
  return (
    <>
      <SiteHeader signedIn={site.signedIn} />
      <main>{children}</main>
      <SiteFooter items={site.items} signedIn={site.signedIn} banner={false} />
    </>
  );
}

/** A product with a sample design on it. */
export const Printed = ({ type, color = "#ffffff", design, className, ...rest }) => (
  <Mockup type={type} color={color} layers={design ? templateLayers(design) : []} className={className} {...rest} />
);

export function GuideCards({ guides, heading: Heading = "h3" }) {
  return (
    <ul className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {guides.map((g) => (
        <li key={g.slug}>
          <Link href={`/resources/${g.slug}`} className="group block">
            <span className="block overflow-hidden rounded-tile" style={{ background: g.cover.bg }}>
              <Printed type={g.cover.type} color={g.cover.color} design={g.cover.design} className="mx-auto w-[64%] py-3 transition-transform duration-300 motion-safe:group-hover:scale-[1.04]" />
            </span>
            <Heading className="mt-4 text-xl group-hover:underline group-hover:underline-offset-4">{g.title}</Heading>
            <p className="mt-1.5 text-soft">{g.summary}</p>
            <p className="mt-2 text-sm font-semibold">{g.topic}, {g.minutes} min read</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Closing({ title, href, action = "Start designing" }) {
  return (
    <section className="overflow-hidden bg-marigold">
      <div className={`${WRAP} flex flex-col items-center pt-20 text-center`}>
        <h2 className="max-w-[16ch] text-[clamp(2.2rem,5vw,4rem)] font-extrabold">{title}</h2>
        <Link href={href} className="btn btn-ink btn-lg mt-7">{action}</Link>
        <div className="mt-10 -mb-12 flex w-full max-w-3xl items-end justify-center" aria-hidden="true">
          <Printed type="tote" color="#f1e9d8" design="bloom" className="-mr-6 w-[34%] -rotate-6" />
          <Printed type="tee" color="#ffffff" design="sunday" className="relative w-[42%]" />
          <Printed type="hoodie" color="#24523f" design="star" className="-ml-6 w-[34%] rotate-6" />
        </div>
      </div>
    </section>
  );
}
