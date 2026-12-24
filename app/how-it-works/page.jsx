import Link from "next/link";
import { Closing, GuideCards, H1, H2, Printed, SitePage, WRAP } from "@/components/site/Parts";
import ProfitCalculator from "@/components/site/ProfitCalculator";
import { CreateScene, OrderScene, PublishScene, SelectScene } from "@/components/site/StepScenes";
import { Icon } from "@/components/ui";
import { money } from "@/lib/format";
import { GUIDES } from "@/lib/guides";
import { byMockup } from "@/lib/mockups";
import { getSiteData } from "@/lib/siteData";

export const metadata = {
  title: "How Printoutly works",
  description: "Design a product, list it in your shop, and we print and ship each order. See the steps, the costs and what you keep.",
};

export default async function HowItWorks() {
  const site = await getSiteData();
  const { items, startHref } = site;
  const tee = byMockup(items, "tee");
  const steps = [
    ["Pick a product", `Choose from ${items.length} products to wear, carry and keep at home. Each shows what it costs to make.`, "/browse", "See the catalog", <SelectScene key="a" items={items} />],
    ["Add your design", "Type words, place shapes or upload your art. The free editor shows it on the product as you work.", startHref, "Open the editor", <CreateScene key="b" />],
    ["List it in your shop", "Copy the product's SKUs into your Shopify, Etsy or WooCommerce listing, and its orders find their way to us.", "/resources/connect-your-store", "How to connect a shop", <PublishScene key="c" items={items} />],
    ["Sell, and keep the difference", "We print, pack and ship each order. You pay for the product and shipping, and the rest is yours.", "/resources/price-your-products", "How to set a price", <OrderScene key="d" items={items} />],
  ];
  return (
    <SitePage site={site}>
      <section className="overflow-hidden bg-[#f7b5bf]">
        <div className={`${WRAP} grid items-center gap-8 py-14 md:grid-cols-2 lg:min-h-[36rem]`}>
          <div>
            <h1 className={H1}>How Printoutly works</h1>
            <p className="mt-6 max-w-[42ch] text-lg">You make the design. We make the product when someone buys it, and send it to them under your shop name.</p>
            <Link href={startHref} className="btn btn-ink btn-lg mt-8">Start designing</Link>
            <p className="mt-4">Free to use, no minimum order, {items.length} products.</p>
          </div>
          <Printed type="sweatshirt" color="#24523f" design="loud" animateKey="hero" label="Green sweatshirt with a sample design" className="mx-auto w-full max-w-lg" />
        </div>
      </section>

      <section className={`${WRAP} py-20`}>
        <h2 className={`${H2} mb-10`}>From idea to first sale in four steps</h2>
        <ol className="grid gap-x-6 gap-y-12 md:grid-cols-2">
          {steps.map(([title, text, href, action, scene], i) => (
            <li key={title}>
              <div className="overflow-hidden rounded-tile">{scene}</div>
              <h3 className="mt-5 text-[1.75rem]">{i + 1}. {title}</h3>
              <p className="mt-2 max-w-[52ch] text-base text-soft">{text}</p>
              <Link href={href} className="link mt-3 inline-block text-base">{action}</Link>
            </li>
          ))}
        </ol>
      </section>

      <section id="calculator" className="scroll-mt-20 border-t border-line">
        <div className={`${WRAP} py-20`}>
          <h2 className={`${H2} mb-10`}>See what you could keep</h2>
          <ProfitCalculator items={items} startHref={startHref} signedIn={site.signedIn} />
        </div>
      </section>

      <section className="bg-mist">
        <div className={`${WRAP} py-20`}>
          <h2 className={`${H2} mb-10`}>Why shops pick Printoutly</h2>
          <ul className="grid gap-5 md:grid-cols-3">
            <li className="flex flex-col overflow-hidden rounded-tile bg-white">
              <div className="num flex aspect-[16/10] flex-col justify-center gap-2 bg-[#cde4d9] px-[12%] text-lg" aria-hidden="true">
                <p className="flex justify-between"><span>Product</span><b>{money(tee.baseCents)}</b></p>
                <p className="flex justify-between"><span>Shipping</span><b>{money(tee.shippingCents)}</b></p>
                <p className="flex justify-between border-t-2 border-ink pt-2 text-2xl font-extrabold"><span>Total</span><span>{money(tee.baseCents + tee.shippingCents)}</span></p>
              </div>
              <div className="p-6"><h3 className="text-2xl">You see every cost first</h3><p className="mt-2 text-base text-soft">Product and shipping prices are on show before you design anything, so your margin never surprises you.</p></div>
            </li>
            <li className="flex flex-col overflow-hidden rounded-tile bg-white">
              <div className="grid aspect-[16/10] place-items-center bg-[#fbe6a6]" aria-hidden="true">
                <p className="num rounded-tile bg-white px-6 py-4 text-center"><span className="block text-soft">Order cancelled</span><b className="text-3xl font-extrabold text-brand-dark">+{money(tee.baseCents + tee.shippingCents)}</b></p>
              </div>
              <div className="p-6"><h3 className="text-2xl">Change your mind until it ships</h3><p className="mt-2 text-base text-soft">Cancel an order any time before it leaves and the full cost goes back to your wallet.</p></div>
            </li>
            <li className="flex flex-col overflow-hidden rounded-tile bg-white">
              <div className="flex aspect-[16/10] items-center justify-center overflow-hidden bg-[#dcd8f0]" aria-hidden="true">
                {[["mug", "bloom"], ["tee", "bloom"], ["bottle", "bloom"]].map(([t, d]) => <Printed key={t} type={t} design={d} className="-mx-[2%] w-[38%]" />)}
              </div>
              <div className="p-6"><h3 className="text-2xl">One design, many products</h3><p className="mt-2 text-base text-soft">The same artwork fits a tee, a mug or a bottle. Switch the product in the editor and your design moves with it.</p></div>
            </li>
          </ul>
        </div>
      </section>

      <section className={`${WRAP} py-20`}>
        <div className="grid overflow-hidden rounded-tile border border-ink lg:grid-cols-[1fr_1.3fr]">
          <div className="bg-brand p-7 text-white sm:p-10">
            <h2 className="text-2xl">One plan, for everyone</h2>
            <p className="num mt-6 text-[clamp(4rem,9vw,7rem)] leading-none font-extrabold tracking-[-0.05em]">$0</p>
            <p className="mt-2 text-lg">a month</p>
            <Link href={startHref} className="btn btn-lg mt-8 bg-marigold text-ink hover:bg-white">Start for free</Link>
          </div>
          <div className="grid gap-8 p-7 sm:grid-cols-2 sm:p-10">
            <div>
              <h3 className="text-xl">Included</h3>
              <ul className="mt-4 space-y-3 text-base">
                {["The design editor and starters", "As many products as you like", "Shopify, Etsy and WooCommerce orders", "Order history and tracking", "Automatic production, if you want it"].map((t) => (
                  <li key={t} className="flex gap-2.5"><Icon name="check" className="mt-0.5 text-brand" />{t}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xl">You pay per order</h3>
              <dl className="mt-4 space-y-3 text-base">
                <div><dt className="font-bold">The product</dt><dd className="text-soft">From {money(Math.min(...items.map((i) => i.baseCents)))}, printing included</dd></div>
                <div><dt className="font-bold">Shipping</dt><dd className="text-soft">From {money(Math.min(...items.map((i) => i.shippingCents)))} for the first item, $1.50 for each one after</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section className={`${WRAP} pb-20`}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className={H2}>Read before you start</h2>
          <Link href="/resources" className="link text-base">All guides</Link>
        </div>
        <GuideCards guides={GUIDES.slice(0, 3)} />
      </section>
      <Closing title="Put your first design on something" href={startHref} />
    </SitePage>
  );
}
