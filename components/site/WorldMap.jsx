import { LAND, PINS } from "@/lib/worldMap";

const ROUTES = [
  ["losangeles", "newyork"], ["chicago", "mexico"], ["newyork", "london"], ["bogota", "saopaulo"], ["saopaulo", "lagos"],
  ["lisbon", "berlin"], ["london", "stockholm"], ["berlin", "cairo"], ["cairo", "karachi"], ["nairobi", "capetown"],
  ["dubai", "delhi"], ["delhi", "seoul"], ["bangkok", "tokyo"], ["singapore", "sydney"], ["sydney", "auckland"],
];

function arc(from, to) {
  const [[x1, y1], [x2, y2]] = [PINS[from], PINS[to]];
  const lift = Math.hypot(x2 - x1, y2 - y1) * 0.28;
  return `M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.round((y1 + y2) / 2 - lift)} ${x2} ${y2}`;
}

export default function WorldMap({ items }) {
  // Counted from the catalog, so these stay true as it changes.
  const facts = [
    [items.length, "products ready for your design"],
    [3, "shop platforms: Shopify, Etsy and WooCommerce"],
    ["$0", "a month, with no minimum order"],
  ];
  return (
    <section className="overflow-hidden bg-[#a9cbe8] py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-[clamp(2rem,4vw,3.2rem)]">Your customers can be anywhere</h2>
          <p className="mt-4 text-lg">Take orders from any city on the map. Each one lands in the same dashboard, ready to print.</p>
        </div>
        <div className="mt-12 grid items-center gap-10 lg:grid-cols-[210px_1fr] lg:gap-12">
          <dl className="order-2 grid gap-6 sm:grid-cols-3 lg:order-1 lg:grid-cols-1 lg:gap-9">
            {facts.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse justify-end border-t-2 border-ink pt-4">
                <dt className="mt-2">{label}</dt>
                <dd className="num text-6xl leading-none font-extrabold tracking-[-0.045em]">{value}</dd>
              </div>
            ))}
          </dl>
          <svg viewBox="25 5 940 490" className="order-1 -mx-3 w-[calc(100%+1.5rem)] lg:order-2 lg:mx-0 lg:w-full" role="img" aria-label="World map with example delivery routes between cities">
            <path d={LAND} stroke="#fff" strokeWidth="7" strokeLinecap="round" />
            <g fill="none" stroke="#1b1b18" strokeWidth="1.6" strokeDasharray="5 5" className="route-flow">
              {ROUTES.map(([a, b]) => <path key={a + b} d={arc(a, b)} />)}
            </g>
            {Object.entries(PINS).map(([city, [x, y]]) => (
              <g key={city} transform={`translate(${x} ${y})`}>
                <path d="M0 0C-3 -5 -7 -8 -7 -13A7 7 0 0 1 7 -13C7 -8 3 -5 0 0Z" fill="#1b1b18" />
                <circle cy="-13" r="2.6" fill="#fff" />
              </g>
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}
