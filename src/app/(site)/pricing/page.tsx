import { CircleCheck } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
export const metadata = pageMeta({ title: "Pricing: Free and Premium Plans", description: "Start free with unlimited product designs and stores. Upgrade to Premium for up to 20% off every product. No monthly minimums.", path: "/pricing" });
const plans = [
  { name: "Free", price: "$0", note: "For merchants just starting out", items: ["Unlimited product designs", "Up to 5 stores per account", "Etsy & pop-up store integrations", "Mockup generator", "24/7 merchant support"], cta: "Start for free" },
  { name: "Premium", price: "$29", note: "For growing businesses", items: ["Everything in Free", "Up to 20% discount on all products", "Up to 10 stores per account", "Priority order routing", "Custom branded inserts"], cta: "Start Premium", featured: true },
  { name: "Enterprise", price: "Custom", note: "For 10,000+ orders a day", items: ["Everything in Premium", "Unlimited stores", "Dedicated account manager", "Custom API integration", "Volume pricing"], cta: "Contact sales" },
];
export default function Pricing() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-20">
      <h1 className="text-center font-display text-6xl font-black uppercase">Simple pricing</h1>
      <p className="mt-4 text-center text-lg text-ink-soft">Create products for free. Pay only for what you sell.</p>
      <div className="mt-14 grid gap-6 md:grid-cols-3">
        {plans.map((p) => (
          <div key={p.name} className={`rounded-2xl p-8 ${p.featured ? "bg-forest text-white" : "bg-surface"}`}>
            <h3 className="text-2xl font-black">{p.name}</h3>
            <p className={`text-sm ${p.featured ? "text-white/70" : "text-ink-muted"}`}>{p.note}</p>
            <p className="mt-6 font-display text-5xl font-black">{p.price}<span className="text-base font-medium">{p.price.startsWith("$") && p.price !== "$0" ? "/mo" : ""}</span></p>
            <ul className="mt-6 space-y-3 text-sm">{p.items.map((i) => <li key={i} className="flex gap-2"><CircleCheck className="mt-0.5 h-4 w-4 flex-none text-mint-dark" />{i}</li>)}</ul>
            <Link href="/signup" className={`mt-8 w-full ${p.featured ? "btn-mint" : "btn-outline"}`}>{p.cta}</Link>
          </div>
        ))}
      </div>
    </main>
  );
}
