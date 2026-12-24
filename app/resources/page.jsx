import Link from "next/link";
import { Closing, GuideCards, H1, H2, Printed, SitePage, WRAP } from "@/components/site/Parts";
import { Icon } from "@/components/ui";
import { GUIDES } from "@/lib/guides";
import { getSiteData } from "@/lib/siteData";

export const metadata = {
  title: "Resource center",
  description: "Short guides on designing, pricing and selling print on demand products, and answers to common questions.",
};

const QUESTIONS = [
  ["Does it cost anything to start?", "No. The account and the editor are free. You pay for a product and its shipping when there is an order, or when you buy a sample for yourself."],
  ["Which shops can I connect?", "Shopify, Etsy and WooCommerce. You can also type in an order by hand, which is useful for market stalls and friends."],
  ["Do you add the product to my shop for me?", "Not yet. You make the listing in your own shop and paste in the SKUs from your product, so orders are matched to it."],
  ["When am I charged for an order?", "The cost is reserved when the order arrives and charged when it goes to production."],
  ["Can I cancel an order?", "Yes, until it ships. The cost goes back to your wallet."],
  ["What files can I upload?", "PNG, JPG or WebP, up to 8 MB each."],
];

export default async function Resources() {
  const site = await getSiteData();
  const [first, ...rest] = GUIDES;
  return (
    <SitePage site={site}>
      <section className={`${WRAP} pt-14 pb-20`}>
        <h1 className={H1}>Resource center</h1>
        <p className="mt-5 max-w-[52ch] text-lg text-soft">Short guides for making things people want, and getting paid for them.</p>
        <Link href={`/resources/${first.slug}`} className="group mt-10 grid items-center overflow-hidden rounded-tile md:grid-cols-2" style={{ background: first.cover.bg }}>
          <span className="block p-7 sm:p-10">
            <span className="block font-semibold">{first.topic}, {first.minutes} min read</span>
            <span className="mt-3 block text-[clamp(1.8rem,3.4vw,2.8rem)] leading-tight font-bold tracking-tight group-hover:underline group-hover:underline-offset-4">{first.title}</span>
            <span className="mt-3 block text-lg">{first.summary}</span>
          </span>
          <Printed type={first.cover.type} color={first.cover.color} design={first.cover.design} className="mx-auto w-full max-w-sm" />
        </Link>
        <h2 className="mt-16 mb-6 text-[1.75rem]">More guides</h2>
        <GuideCards guides={rest} />
      </section>
      <section className="bg-mist">
        <div className={`${WRAP} grid gap-8 py-20 lg:grid-cols-[1fr_1.6fr]`}>
          <h2 className={H2}>Common questions</h2>
          <div className="border-t border-edge/50">
            {QUESTIONS.map(([q, a]) => (
              <details key={q} className="group border-b border-edge/50">
                <summary className="flex list-none items-center justify-between gap-4 py-5 text-lg font-bold [&::-webkit-details-marker]:hidden">{q}<Icon name="chevron" className="transition-transform group-open:rotate-180" /></summary>
                <p className="max-w-[60ch] pb-6 text-base">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <Closing title="Ready to make something?" href={site.startHref} />
    </SitePage>
  );
}
