import Link from "next/link";
import { Closing, H1, H2, Printed, SitePage, WRAP } from "@/components/site/Parts";
import { Icon } from "@/components/ui";
import { money } from "@/lib/format";
import { byMockup } from "@/lib/mockups";
import { getSiteData } from "@/lib/siteData";

export const metadata = {
  title: "Print on demand 101",
  description: "What print on demand is, how it compares with buying stock, what it is good at and where it falls short.",
};

const COMPARE = [
  ["Money before your first sale", "None for stock", "A full batch, paid up front"],
  ["Unsold items", "There are none", "Yours to store or discount"],
  ["Cost of each item", "Higher", "Lower in large batches"],
  ["Trying a new design", "Minutes", "Another batch"],
  ["Packing and posting", "Done for you", "You, or someone you pay"],
  ["Time to reach the customer", "Printing time plus delivery", "Delivery only"],
];
const REASONS = [
  { title: "Work for yourself, from anywhere", text: "There is no workshop to rent and nothing to pack. Designing and telling people about it fit around a job, a course or a family.", bg: "#a9cbe8", items: [["mousepad", "#ffffff", "tide"], ["mug", "#f2b632", "race"]] },
  { title: "Find out what sells before you spend", text: "Put up five ideas and see which one people order. The four that flop cost you an afternoon, not a garage full of shirts.", bg: "#f7b5bf", items: [["tee", "#ffffff", "sunday"], ["tee", "#24252a", "loud"]] },
  { title: "Costs that follow your sales", text: "You pay for a product when a customer has already bought it. A quiet month costs you nothing here.", bg: "#9fd0ba", items: [["tote", "#f1e9d8", "bloom"], ["notebook", "#f2b632", "race"]] },
];
const REASONS_US = [
  ["wallet", "Prices up front", "Every product shows its printing and shipping cost before you begin."],
  ["shapes", "An editor that is ready to use", "Text, shapes, seven lettering styles, your own uploads, and starters when you are stuck."],
  ["store", "Works with your shop", "Take orders from Shopify, Etsy and WooCommerce in one dashboard."],
  ["undo", "Room for mistakes", "Cancel before an order ships and its cost returns to your wallet."],
  ["box", "Sent as yours", "Orders are packed under your shop name, with tracking once they leave."],
];

export default async function PrintOnDemand() {
  const site = await getSiteData();
  const { items, startHref } = site;
  const hoodie = byMockup(items, "hoodie");
  const steps = [
    ["Pick your product", `Browse ${items.length} products by who they are for. Look at the cost, the colors and how long each takes to ship.`],
    ["Make it yours", "Upload artwork or build something from text and shapes. Drag it into place on the product."],
    ["Preview it, then order one", "Click through the colors to check the design works on each. Then order a sample to your own address."],
    ["Publish and sell", "Add it to your shop with its SKUs. When someone buys, the order comes to us to print and ship."],
  ];
  return (
    <SitePage site={site}>
      <section className="overflow-hidden bg-[#cde4d9]">
        <div className={`${WRAP} grid items-center gap-6 py-14 md:grid-cols-[1.05fr_1fr] lg:min-h-[38rem]`}>
          <div>
            <h1 className={H1}>Print on demand, explained</h1>
            <p className="mt-6 max-w-[44ch] text-lg">Products get made after someone buys them, one at a time. You run the shop and the ideas. A printer makes and posts each order.</p>
            <Link href={startHref} className="btn btn-primary btn-lg mt-8">Start designing</Link>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-lg" aria-hidden="true">
            <Printed type="tank" design="sunday" className="absolute top-0 left-0 w-[52%] -rotate-6" />
            <Printed type="tote" color="#f1e9d8" design="tide" className="absolute top-[2%] right-0 w-[46%] rotate-12" />
            <Printed type="hoodie" color="#a63d2f" design="star" className="absolute bottom-0 left-[6%] w-[54%] rotate-3" />
            <Printed type="bottle" color="#25335c" design="loud" className="absolute right-[2%] bottom-[2%] w-[44%] -rotate-12" />
          </div>
        </div>
      </section>

      <section className={`${WRAP} grid items-center gap-12 py-20 lg:grid-cols-2`}>
        <div>
          <h2 className={H2}>What is print on demand?</h2>
          <div className="mt-6 max-w-[58ch] space-y-4 text-lg">
            <p>In an ordinary shop you buy a pile of products, then hope they sell. Print on demand turns that around. The product exists as a picture in your shop until somebody orders it. Only then is it printed.</p>
            <p>The order goes to the printer, who makes that single item and posts it to your customer. Your customer pays you, you pay the printer, and you keep what is in between.</p>
            <p>So there is no stock to buy, store or throw away. Your job is the part a printer cannot do: having ideas people want.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4" aria-hidden="true">
          <div className="grid place-items-center rounded-tile bg-[#dcd8f0] p-4"><Printed type="hoodie" color="#24252a" design="star" showArea /></div>
          <div className="num flex flex-col justify-end rounded-tile bg-ink p-5 text-white">
            <p className="text-lg">Someone bought your hoodie</p>
            <p className="mt-2 text-[clamp(1.9rem,4vw,3rem)] leading-none font-extrabold text-marigold">{money(hoodie.suggestedCents)}</p>
          </div>
          <div className="num flex flex-col justify-end rounded-tile bg-brand p-5 text-white">
            <p className="text-lg">You keep, after printing and shipping</p>
            <p className="mt-2 text-[clamp(1.9rem,4vw,3rem)] leading-none font-extrabold">{money(hoodie.suggestedCents - hoodie.baseCents - hoodie.shippingCents)}</p>
          </div>
          <div className="grid place-items-center rounded-tile bg-[#fbe6a6] p-4"><Printed type="postcard" design="race" /></div>
        </div>
      </section>

      <section className="bg-mist">
        <div className={`${WRAP} py-20`}>
          <h2 className={`${H2} mb-8`}>Compared with buying stock</h2>
          <div className="overflow-x-auto rounded-tile border border-ink bg-white">
            <table className="w-full text-left text-sm sm:text-base">
              <thead><tr className="bg-ink text-white"><td className="p-2.5 align-top sm:p-4" /><th scope="col" className="p-2.5 align-top sm:p-4">Print on demand</th><th scope="col" className="p-2.5 align-top sm:p-4">Buying stock</th></tr></thead>
              <tbody>{COMPARE.map(([k, a, b]) => <tr key={k} className="border-t border-line"><th scope="row" className="p-2.5 align-top sm:p-4 font-semibold">{k}</th><td className="p-2.5 align-top sm:p-4">{a}</td><td className="p-2.5 align-top sm:p-4 text-soft">{b}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="mt-5 max-w-[70ch] text-base">It is not always the better choice. If you already know you will sell hundreds of one design, a bulk order is cheaper per item. Many shops test ideas on demand first, then buy stock of the winners.</p>
        </div>
      </section>

      <section className={`${WRAP} grid gap-10 py-20 lg:grid-cols-2 lg:gap-16`}>
        <div className="grid place-items-center self-start rounded-tile bg-marigold p-8"><Printed type="mug" design="bloom" label="Mug with a sample design" className="w-full max-w-md" /></div>
        <div>
          <h2 className={H2}>Your first product, step by step</h2>
          <div className="mt-8 border-t border-line">
            {steps.map(([t, p], i) => (
              <details key={t} name="steps" open={i === 0} className="group border-b border-line">
                <summary className="flex list-none items-center justify-between gap-4 py-5 text-xl font-bold [&::-webkit-details-marker]:hidden">{i + 1}. {t}<Icon name="chevron" className="transition-transform group-open:rotate-180" /></summary>
                <p className="max-w-[54ch] pb-6 text-base text-soft">{p}</p>
              </details>
            ))}
          </div>
          <Link href="/resources/start-a-print-on-demand-shop" className="link mt-6 inline-block text-base">Read the full guide</Link>
        </div>
      </section>

      <section className={`${WRAP} pb-20`}>
        <h2 className={`${H2} mb-10 max-w-[20ch]`}>Why it suits a new shop</h2>
        <div className="space-y-12 md:space-y-16">
          {REASONS.map((r, i) => (
            <div key={r.title} className="grid items-center gap-6 md:grid-cols-2 md:gap-16">
              <div className={`flex items-center justify-center overflow-hidden rounded-tile p-6 ${i % 2 ? "md:order-2" : ""}`} style={{ background: r.bg }} aria-hidden="true">
                {r.items.map(([type, color, design], n) => <Printed key={n} type={type} color={color} design={design} className={`-mx-[3%] w-[54%] ${n ? "rotate-6" : "-rotate-6"}`} />)}
              </div>
              <div><h3 className="text-[1.75rem]">{r.title}</h3><p className="mt-3 max-w-[48ch] text-lg text-soft">{r.text}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-line">
        <div className={`${WRAP} grid gap-10 py-20 lg:grid-cols-[1fr_1.6fr]`}>
          <h2 className={H2}>What you get with Printoutly</h2>
          <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {REASONS_US.map(([icon, t, p]) => (
              <li key={t} className="flex gap-4"><Icon name={icon} size={28} className="mt-0.5 text-brand" /><div><h3 className="text-xl">{t}</h3><p className="mt-1.5 text-base text-soft">{p}</p></div></li>
            ))}
          </ul>
        </div>
      </section>
      <Closing title="Try it with one idea" href={startHref} />
    </SitePage>
  );
}
