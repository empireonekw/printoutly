"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Mockup from "@/components/Mockup";
import { templateLayers } from "@/lib/design";
import { money } from "@/lib/format";
import { TILE } from "@/lib/mockups";

const STEPS = [
  ["Pick a product", "Tees, hoodies, totes, mugs, posters and more, each with its price up front.", "#a9cbe8"],
  ["Add your design", "Type your words, drop in your art, or begin with a starter. The editor is free.", "#f7b5bf"],
  ["Start selling", "Set your price and list it in your shop. We print and ship each order.", "#f7c948"],
];
const SHELF = ["phone", "mug", "tote", "tee", "hoodie"];
const DESIGN = templateLayers("sunday");

export default function StartSteps({ items, startHref }) {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const ref = useRef(null);
  const running = auto && visible && !hovered;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} id="start" className="mx-auto grid max-w-7xl scroll-mt-28 items-center gap-6 px-5 pb-20 sm:px-8 lg:grid-cols-2 lg:gap-20"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <div className="contents lg:block">
        <h2 className="max-w-[12ch] text-[clamp(2rem,4vw,3.2rem)]">Start with $0 in stock</h2>
        <ol className="order-3 lg:mt-8">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <button type="button" aria-pressed={i === step} onClick={() => { setAuto(false); setStep(i); }} className="group grid w-full grid-cols-[2.5rem_1fr] py-6 text-left">
                <span className="num text-2xl leading-tight font-bold">{i + 1}</span>
                <span>
                  <span className="block text-2xl leading-tight font-bold tracking-tight group-hover:underline group-hover:underline-offset-4">{title}</span>
                  <span className="mt-1.5 block max-w-[46ch] text-soft">{text}</span>
                </span>
              </button>
              <span className="block h-0.5 bg-line" aria-hidden="true">
                {i === step && (
                  <span className={`block h-full bg-ink ${auto ? "step-line" : ""}`} style={{ animationPlayState: running ? "running" : "paused" }} onAnimationEnd={() => setStep((step + 1) % STEPS.length)} />
                )}
              </span>
            </li>
          ))}
        </ol>
        <Link href={startHref} className="btn btn-primary btn-lg order-4 justify-self-start lg:mt-9">Start designing</Link>
      </div>

      <div className="relative order-2 aspect-[5/4] sm:aspect-square overflow-hidden rounded-tile transition-colors duration-500 lg:aspect-[6/7]" style={{ background: STEPS[step][2] }} aria-hidden="true">
        {step === 0 && <Shelf items={items} running={running} />}
        {step === 1 && <Design />}
        {step === 2 && <Listing item={items.find((i) => i.mockup === "tee") ?? items[0]} />}
      </div>
    </section>
  );
}

function Shelf({ items, running }) {
  const [at, setAt] = useState(1);
  const cards = SHELF.map((m) => items.find((i) => i.mockup === m)).filter(Boolean);
  const last = Math.max(0, cards.findIndex((c) => c.mockup === "tee"));

  // Browses along the shelf and settles on the tee, which the next step designs.
  useEffect(() => {
    if (!running || at >= last || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setAt(at + 1), 1500);
    return () => clearTimeout(t);
  }, [running, at, last]);

  return (
    <>
      <div className="absolute inset-y-0 left-1/2 flex items-center transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ width: `${cards.length * 46}%`, transform: `translateX(${(-(at + 0.5) / cards.length) * 100}%)` }}>
        {cards.map((c, i) => (
          <div key={c.slug} className="flex-1 px-[1.2%]">
            <div className={`rounded-tile border-2 bg-white p-3 transition-[border-color,opacity] duration-300 ${i === at ? "border-ink" : "border-transparent opacity-70"}`}>
              <div className="rounded-ctl p-2" style={{ background: TILE[c.mockup] }}><Mockup type={c.mockup} color={c.colors[0].hex} /></div>
              <p className="mt-2.5 truncate font-bold">{c.title}</p>
              <p className="num text-sm text-soft">from {money(c.baseCents)}</p>
            </div>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 40 44" className="absolute top-[62%] left-[60%] w-[13%]">
        <path d="M4 3L36 22L22 25.5L30 39L22.5 42.5L15 29L5 38Z" fill="#fff" stroke="#1b1b18" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </>
  );
}

function Design() {
  return (
    <div className="grid h-full place-items-center">
      <Mockup type="tee" color="#ffffff" layers={DESIGN} animateKey="start" showArea className="w-[92%]" />
      <div className="absolute bottom-[6%] flex gap-2 rounded-ctl bg-white p-2.5">
        {["#ffffff", "#24252a", "#e6dcc8", "#24523f", "#a9cbe8"].map((c, i) => (
          <span key={c} className={`size-7 rounded-full border border-ink/25 ${i === 0 ? "outline-2 outline-offset-2 outline-ink" : ""}`} style={{ background: c }} />
        ))}
      </div>
    </div>
  );
}

function Listing({ item }) {
  const rows = [["Your price", item.suggestedCents], ["Printing", -item.baseCents], ["Shipping", -item.shippingCents]];
  return (
    <div className="grid h-full place-items-center">
      <div className="step-rise num grid w-[90%] grid-cols-[2fr_3fr] items-center gap-4 rounded-tile bg-white p-4 text-sm sm:block sm:w-[66%] sm:text-base">
        <div className="rounded-ctl" style={{ background: TILE.tee }}><Mockup type="tee" color="#ffffff" layers={DESIGN} className="mx-auto w-4/5" /></div>
        <div>
        <p className="text-lg font-bold sm:mt-3">Sunday Club Tee</p>
        {rows.map(([k, v]) => <p key={k} className="mt-1 flex justify-between text-soft"><span>{k}</span><span>{money(v)}</span></p>)}
        <p className="mt-2 flex justify-between border-t border-line pt-2 font-bold text-brand-dark"><span>You keep</span><span>{money(item.suggestedCents - item.baseCents - item.shippingCents)}</span></p>
        </div>
      </div>
    </div>
  );
}
