"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Mockup from "@/components/Mockup";
import { templateLayers } from "@/lib/design";
import { isDark } from "@/lib/mockups";

const SCENES = [
  { type: "tee", name: "Tee", template: "sunday", color: "#ffffff", bg: "#f7c948" },
  { type: "hoodie", name: "Hoodie", template: "star", color: "#24252a", bg: "#f7b5bf" },
  { type: "tote", name: "Tote", template: "bloom", color: "#f1e9d8", bg: "#a9cbe8" },
  { type: "mug", name: "Mug", template: "tide", color: "#ffffff", bg: "#f58a6c" },
  { type: "poster", name: "Poster", template: "race", color: "#ffffff", bg: "#9fd0ba" },
];
const COLORS = [["White", "#ffffff"], ["Natural", "#f1e9d8"], ["Sky", "#a9cbe8"], ["Rose", "#eeb4bd"], ["Forest", "#24523f"], ["Ink", "#24252a"]];

export default function Hero({ startHref }) {
  const [i, setI] = useState(0);
  const [color, setColor] = useState(null);
  const [words, setWords] = useState("");
  const [touched, setTouched] = useState(false);
  const scene = SCENES[i];
  const base = color ?? scene.color;

  // Cycles on its own until the visitor takes over.
  useEffect(() => {
    if (touched || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => !document.hidden && setI((n) => (n + 1) % SCENES.length), 3600);
    return () => clearInterval(t);
  }, [touched]);

  const layers = words.trim()
    ? [
        { id: "burst", type: "shape", shape: "burst", x: 0, y: -26, size: 46, rotation: 0, color: "#f0492e" },
        { id: "words", type: "text", text: words, x: 0, y: 28, size: Math.min(34, 150 / Math.max(words.length, 4)), rotation: 0, arc: 0, font: "bungee", color: isDark(base) ? "#ffffff" : "#1b1b18" },
      ]
    : templateLayers(scene.template);

  const take = (fn) => { setTouched(true); fn(); };

  return (
    <section className="transition-colors duration-500" style={{ background: scene.bg }}>
      <div className="mx-auto grid max-w-7xl items-center gap-x-10 px-5 pt-10 pb-12 sm:px-8 lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[1fr_1.05fr] lg:py-6">
        <div>
          <h1 className="text-[clamp(2.9rem,6.4vw,5.6rem)] leading-[0.95] font-extrabold tracking-[-0.045em]">Your art, on things people keep.</h1>
          <p className="mt-6 max-w-[42ch] text-lg leading-relaxed">
            Design a product, list it in your shop, and we print, pack and ship each order under your name. No stock, no minimums.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={startHref} className="btn btn-ink btn-lg">Start designing</Link>
            <a href="#catalog" className="btn btn-lg border-[1.5px] border-ink hover:bg-ink hover:text-white">Browse products</a>
          </div>
        </div>

        <div className="mt-6 lg:mt-0">
          <Mockup type={scene.type} color={base} layers={layers} animateKey={`${i}-${words.trim() ? "w" : "t"}`} label={`${scene.name} with a sample design`} className="mx-auto w-full max-w-[min(560px,62dvh)]" />
          <div className="mx-auto max-w-[560px] rounded-tile bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex flex-wrap" role="group" aria-label="Product">
                {SCENES.map((s, n) => (
                  <button key={s.type} aria-pressed={n === i} onClick={() => take(() => { setI(n); setColor(null); })} className={`min-h-9 rounded-ctl px-3 font-semibold ${n === i ? "bg-ink text-white" : "hover:bg-mist"}`}>
                    {s.name}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5 px-1" role="group" aria-label="Product color">
                {COLORS.map(([name, hex]) => (
                  <button key={hex} aria-label={name} aria-pressed={hex === base} onClick={() => take(() => setColor(hex))} className={`size-7 rounded-full border border-ink/25 ${hex === base ? "outline-2 outline-offset-2 outline-ink" : ""}`} style={{ background: hex }} />
                ))}
              </div>
            </div>
            <label className="mt-2 block">
              <span className="sr-only">Your words on the product</span>
              <input value={words} maxLength={14} onFocus={() => setTouched(true)} onChange={(e) => setWords(e.target.value)} placeholder="Type your shop name to print it" className="field min-h-12 text-base" />
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
