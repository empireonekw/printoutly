"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import CatalogGrid from "@/components/CatalogGrid";
import Mockup from "@/components/Mockup";
import { Icon } from "@/components/ui";
import { catalogUrl, categoriesOf, DEPARTMENTS, FILTERS, inDepartment } from "@/lib/departments";
import { templateLayers } from "@/lib/design";
import { TILE } from "@/lib/mockups";

const CARDS = [
  ["T-shirts", { c: "T-shirts" }, "tee", "#ffffff"], ["Hoodies", { c: "Hoodies" }, "hoodie", "#24523f"], ["Hats", { c: "Hats" }, "cap", "#25335c"],
  ["Drinkware", { c: "Drinkware" }, "bottle", "#ffffff"], ["Wall art", { c: "Wall art" }, "canvas", "#ffffff"], ["New arrivals", { f: "new" }, "candle", "#ffffff"],
];

/** Catalog with category menus and search. The view lives in the URL, so it can be shared and the back button works. */
export default function CatalogBrowser({ items, base, linkFor }) {
  const params = useSearchParams();
  const d = DEPARTMENTS.find((x) => x.id === params.get("d"));
  const c = params.get("c") || "";
  const f = Object.hasOwn(FILTERS, params.get("f") ?? "") ? params.get("f") : "";
  const [q, setQ] = useState(params.get("q") ?? "");
  const [menu, setMenu] = useState(null);
  const root = useRef(null);
  const closing = useRef(null);
  const results = useRef(null);

  // Typing writes to the URL. These bring the box back in line when the URL changes some other way.
  const fromUrl = () => setQ(new URLSearchParams(location.search).get("q") ?? "");
  useEffect(fromUrl, [d, c, f]);
  useEffect(() => {
    addEventListener("popstate", fromUrl);
    return () => removeEventListener("popstate", fromUrl);
  }, []);
  useEffect(() => () => clearTimeout(closing.current), []);

  const search = (value) => {
    setQ(value);
    setMenu(null);
    history.replaceState(null, "", catalogUrl(base, { d: d?.id, c, f, q: value.trim() }));
  };
  // Real links, filtered in place: they open in a new tab like any other.
  const view = (to, extra) => ({
    href: catalogUrl(base, to),
    onClick: (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      setMenu(null);
      setQ("");
      history.pushState(null, "", catalogUrl(base, to));
      extra?.();
    },
  });

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const pool = d ? inDepartment(items, d.id) : items;
  const shown = pool.filter((i) => (!c || i.category === c) && (!f || FILTERS[f].test(i)) &&
    words.every((w) => `${i.title} ${i.category} ${i.description} ${(i.departments ?? []).join(" ")}`.toLowerCase().includes(w)));
  const home = !d && !c && !f && !words.length;
  const title = words.length ? `Results for "${q.trim()}"` : [d && (c || f) ? `${d.label}:` : d && `All ${d.all}`, f && FILTERS[f].label, c].filter(Boolean).join(" ");

  const open = (id) => { clearTimeout(closing.current); setMenu(id); };
  const leave = () => { closing.current = setTimeout(() => setMenu(null), 180); };
  const dept = DEPARTMENTS.find((x) => x.id === menu);

  return (
    <div>
      <div ref={root} className="@container relative z-20" onPointerLeave={(e) => e.pointerType === "mouse" && leave()} onPointerEnter={() => clearTimeout(closing.current)}
        onKeyDown={(e) => { if (e.key === "Escape" && menu) { root.current.querySelector(`[data-tab="${menu}"]`)?.focus(); setMenu(null); } }}
        onBlur={(e) => { if (e.relatedTarget && !root.current.contains(e.relatedTarget)) setMenu(null); }}>
        <nav aria-label="Catalog departments" className="-mx-5 flex gap-1 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <a {...view({})} onPointerEnter={() => setMenu(null)} aria-current={!d ? "page" : undefined} className={`btn ${!d ? "bg-ink text-white" : "hover:bg-mist"}`}>For you</a>
          {DEPARTMENTS.map((x) => (
            <button key={x.id} type="button" data-tab={x.id} aria-expanded={menu === x.id} aria-controls="department-menu"
              onPointerEnter={(e) => e.pointerType === "mouse" && open(x.id)}
              // A mouse has already opened it by hovering, so only keyboard and touch toggle it shut.
              onClick={(e) => open(menu === x.id && e.nativeEvent.pointerType !== "mouse" ? null : x.id)}
              className={`btn ${d?.id === x.id ? "bg-ink text-white" : menu === x.id ? "bg-line" : "hover:bg-mist"}`}>
              {x.label}
            </button>
          ))}
        </nav>
        {dept && <Menu key={dept.id} dept={dept} items={inDepartment(items, dept.id)} view={view} />}
      </div>

      <div className="relative mt-4">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-soft" />
        <input type="search" value={q} onChange={(e) => search(e.target.value)} aria-label="Search products" placeholder={d ? `Search ${d.all}` : "Search mugs, hoodies, gifts for kids"} className="field min-h-14 bg-mist pl-12 text-base" />
      </div>

      {home && (
        <section className="mt-10">
          <h2 className="text-[1.75rem]">Good places to start</h2>
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            {CARDS.map(([label, to, mockup, color], i) => (
              <li key={label}>
                <a {...view(to, () => results.current?.scrollIntoView({ block: "nearest" }))} className="group block overflow-hidden rounded-tile border border-line hover:border-ink">
                  <span className="block p-4" style={{ background: TILE[mockup] }}>
                    <Mockup type={mockup} color={color} layers={templateLayers(["sunday", "star", "loud", "bloom", "tide", "bloom"][i])} className="w-full transition-transform duration-300 motion-safe:group-hover:scale-[1.05]" />
                  </span>
                  <span className="block py-4 text-center font-bold">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section ref={results} className="mt-10 scroll-mt-24">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 className="text-[1.75rem]">{home ? "The whole catalog" : title}</h2>
          <p className="num text-soft" role="status">{shown.length} {shown.length === 1 ? "product" : "products"}</p>
        </div>
        {d && (
          <div className="mb-6 flex flex-wrap gap-1.5">
            {["", ...categoriesOf(pool)].map((name) => (
              <a key={name} {...view({ d: d.id, c: name })} aria-current={!f && c === name ? "page" : undefined} className={`inline-flex min-h-9 items-center rounded-ctl px-3.5 font-semibold ${!f && c === name ? "bg-ink text-white" : "bg-mist hover:bg-line"}`}>{name || "All"}</a>
            ))}
          </div>
        )}
        {shown.length ? <CatalogGrid items={shown} linkFor={linkFor} /> : (
          <div className="rounded-tile bg-mist px-6 py-14 text-center">
            <h3 className="text-xl">Nothing matches that yet</h3>
            <p className="mt-2 text-soft">Try a shorter word, or look through everything.</p>
            <a {...view({})} className="btn btn-primary mt-5">Show the whole catalog</a>
          </div>
        )}
      </section>
    </div>
  );
}

function Menu({ dept, items, view }) {
  const quick = Object.entries(FILTERS).filter(([, f]) => items.some(f.test));
  const { promo } = dept;
  return (
    <div id="department-menu" role="region" aria-label={dept.label} className="step-rise inset-x-0 top-full mt-2 grid gap-6 rounded-tile border border-ink bg-white p-5 @3xl:absolute @3xl:grid-cols-[210px_1fr_220px]">
      <ul className="space-y-2.5">
        {quick.map(([id, f]) => {
          const sample = items.find(f.test);
          return (
            <li key={id}>
              <a {...view({ d: dept.id, f: id })} className="flex items-center gap-3 rounded-ctl border border-line p-2 font-bold hover:border-ink">
                <span className="size-12 shrink-0 rounded-[5px] p-1" style={{ background: TILE[sample.mockup] }}><Mockup type={sample.mockup} color={sample.colors[0].hex} /></span>
                {f.label}
              </a>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-col">
        <ul className="columns-2 gap-6">
          {categoriesOf(items).map((name) => (
            <li key={name}><a {...view({ d: dept.id, c: name })} className="block rounded-ctl px-2 py-2 text-base hover:bg-mist hover:underline hover:underline-offset-4">{name}</a></li>
          ))}
        </ul>
        <div className="mt-auto border-t border-line px-2 pt-4"><a {...view({ d: dept.id })} className="link">View all {dept.all}</a></div>
      </div>
      <a {...view({ d: dept.id, c: promo.category })} className="group hidden flex-col rounded-ctl p-4 @3xl:flex" style={{ background: promo.bg }}>
        <Mockup type={promo.mockup} color={promo.color} layers={templateLayers(promo.design)} animateKey={dept.id} className="mx-auto w-full max-w-48" />
        <span className="mt-2 text-xl leading-tight font-bold">{promo.title}</span>
        <span className="btn btn-ink btn-sm mt-3 self-start">See {promo.category.toLowerCase()}</span>
      </a>
    </div>
  );
}
