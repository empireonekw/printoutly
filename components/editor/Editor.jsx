"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Mockup from "@/components/Mockup";
import { api, Field, Icon, useToast } from "@/components/ui";
import { FONTS, SHAPES, TEMPLATES, templateLayers } from "@/lib/design";
import { money, PLATFORM } from "@/lib/format";
import { AREAS, isDark, TILE } from "@/lib/mockups";
import Selection from "./Selection";

const INKS = ["#1b1b18", "#ffffff", "#f0492e", "#f7c948", "#0f6b55", "#1f4fd8", "#f49ab4", "#7a4b2a"];
const uid = () => Math.random().toString(36).slice(2, 10);
const TOOLS = [["product", "Product", "shirt"], ["text", "Text", "text"], ["shapes", "Shapes", "shapes"], ["image", "Image", "image"], ["starters", "Starters", "grid"]];

export default function Editor({ items, stores, product, startSlug }) {
  const router = useRouter();
  const toast = useToast();
  const [item, setItem] = useState(() => items.find((i) => (product ? i._id === product.catalogItem : i.slug === startSlug)) ?? items[0]);
  const [colors, setColors] = useState(product?.colors ?? [item.colors[0].name]);
  const [preview, setPreview] = useState(product?.colors[0] ?? item.colors[0].name);
  const [layers, setLayers] = useState(product?.layers ?? []);
  const [history, setHistory] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [tool, setTool] = useState(product ? "text" : "product");
  const [tab, setTab] = useState("design");
  const [details, setDetails] = useState({ title: product?.title ?? "", description: product?.description ?? "", price: ((product?.retailCents ?? item.suggestedCents) / 100).toFixed(2), stores: product?.stores ?? [] });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const svgRef = useRef(null);
  const drag = useRef(null);
  const area = AREAS[item.mockup];
  const hex = (item.colors.find((c) => c.name === preview) ?? item.colors[0]).hex;
  const ink = isDark(hex) ? "#ffffff" : "#1b1b18";
  const selected = layers.find((l) => l.id === selectedId);

  const commit = useCallback((next) => {
    setHistory((h) => [...h.slice(-49), layers]);
    setLayers(next);
    setDirty(true);
  }, [layers]);
  const undo = useCallback(() => {
    if (!history.length) return;
    setLayers(history.at(-1));
    setHistory(history.slice(0, -1));
  }, [history]);
  const add = (layer) => {
    const l = { id: uid(), x: 0, y: 0, rotation: 0, color: ink, ...layer };
    commit([...layers, l]);
    setSelectedId(l.id);
    setTab("design");
  };
  const patch = (props) => commit(layers.map((l) => (l.id === selectedId ? { ...l, ...props } : l)));
  // Live changes from sliders and typing: one undo step per gesture, taken on focus or pointer down.
  const live = (props) => { setDirty(true); setLayers((ls) => ls.map((l) => (l.id === selectedId ? { ...l, ...props } : l))); };
  const mark = () => setHistory((h) => (h.at(-1) === layers ? h : [...h.slice(-49), layers]));
  const remove = useCallback(() => {
    commit(layers.filter((l) => l.id !== selectedId));
    setSelectedId(null);
  }, [commit, layers, selectedId]);
  const reorder = (by) => {
    const from = layers.findIndex((l) => l.id === selectedId);
    const to = from + by;
    if (to < 0 || to >= layers.length) return;
    const next = [...layers];
    [next[from], next[to]] = [next[to], next[from]];
    commit(next);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); return undo(); }
      if (!selected) return;
      const step = e.shiftKey ? 5 : 1;
      const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (move) { e.preventDefault(); commit(layers.map((l) => (l.id === selectedId ? { ...l, x: l.x + move[0], y: l.y + move[1] } : l))); }
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(); }
      if (e.key === "Escape") setSelectedId(null);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [selected, selectedId, layers, undo, commit, remove]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Screen position to layer units.
  const toUnits = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svgRef.current.getScreenCTM().inverse());
    return { x: (p.x - area.cx) / area.scale, y: (p.y - area.cy) / area.scale };
  };
  const startDrag = (e, layer, mode) => {
    e.stopPropagation();
    e.preventDefault();
    document.activeElement?.blur?.();
    svgRef.current.setPointerCapture(e.pointerId);
    setSelectedId(layer.id);
    setTab("design");
    drag.current = { mode, layer, from: toUnits(e), before: layers, moved: false };
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const p = toUnits(e);
    const { layer, from } = d;
    let next;
    if (d.mode === "move") {
      const snap = (v) => (Math.abs(v) < 2 ? 0 : v);
      next = { x: snap(layer.x + p.x - from.x), y: snap(layer.y + p.y - from.y) };
    } else if (d.mode === "resize") {
      const dist = (q) => Math.hypot(q.x - layer.x, q.y - layer.y);
      next = { size: Math.min(300, Math.max(4, (layer.size * dist(p)) / Math.max(dist(from), 1))) };
    } else {
      let a = (Math.atan2(p.y - layer.y, p.x - layer.x) * 180) / Math.PI + 90;
      if (a > 180) a -= 360;
      const near = Math.round(a / 45) * 45;
      next = { rotation: Math.round(Math.abs(a - near) < 4 ? near : a) };
    }
    if (!d.moved) { d.moved = true; setHistory((h) => [...h.slice(-49), d.before]); setDirty(true); }
    setLayers((ls) => ls.map((l) => (l.id === layer.id ? { ...l, ...next } : l)));
  };
  const endDrag = () => { drag.current = null; };

  function chooseItem(next) {
    const keep = colors.filter((c) => next.colors.some((n) => n.name === c));
    const list = keep.length ? keep : [next.colors[0].name];
    if (Math.round(details.price * 100) === item.suggestedCents) setDetails((d) => ({ ...d, price: (next.suggestedCents / 100).toFixed(2) }));
    setItem(next);
    setColors(list);
    setPreview(list[0]);
    setDirty(true);
  }
  function toggleColor(name) {
    setPreview(name);
    setDirty(true);
    if (!colors.includes(name)) setColors([...colors, name]);
    else if (colors.length > 1 && preview === name) {
      const rest = colors.filter((c) => c !== name);
      setColors(rest);
      setPreview(rest[0]);
    }
  }
  async function upload(file) {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const { src } = await api("uploads", "POST", form);
      const img = new Image();
      img.src = src;
      await img.decode();
      const aspect = img.naturalWidth / img.naturalHeight;
      add({ type: "image", src, aspect, size: aspect >= 1 ? 90 : 90 * aspect });
      if (img.naturalWidth < 1000) toast("This image is under 1000 px wide and may print soft at large sizes.");
    } catch (err) {
      toast(err.message, "error");
    }
    setUploading(false);
  }
  async function save() {
    if (!layers.length) { setTab("design"); return toast("Add text, a shape or an image first.", "error"); }
    if (!details.title.trim()) { setTab("listing"); return toast("Give your product a name.", "error"); }
    setBusy(true);
    try {
      await api(product ? `products/${product._id}` : "products", product ? "PATCH" : "POST", {
        catalogItem: item._id, title: details.title, description: details.description, layers, colors,
        retailCents: Math.round(Number(details.price) * 100) || 0, stores: details.stores,
      });
      setDirty(false);
      toast(product ? "Changes saved" : "Product created");
      router.push("/products");
      router.refresh();
    } catch (err) {
      toast(err.message, "error");
      setBusy(false);
    }
  }

  const cost = item.baseCents;
  const margin = Math.round(Number(details.price) * 100) - cost;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[2rem]">{product ? product.title : "New product"}</h1>
          <p className="mt-1 text-soft">{item.title}, {money(cost)} to make</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-plain" onClick={undo} disabled={!history.length}><Icon name="undo" size={18} />Undo</button>
          <button className="btn btn-primary" onClick={save} disabled={busy}>{busy ? "Saving" : product ? "Save changes" : "Save product"}</button>
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[250px_minmax(0,1fr)_290px]">
        {/* Canvas comes first in small layouts, so the design stays in view. */}
        <section className="rounded-tile xl:order-2" style={{ background: TILE[item.mockup] }} aria-label="Design canvas">
          <Mockup type={item.mockup} color={hex} layers={layers} showArea svgRef={svgRef} label={`${item.title} in ${preview}`}
            className="mx-auto block w-full max-w-[min(100%,68dvh)] touch-none select-none"
            layerProps={(l) => ({ onPointerDown: (e) => startDrag(e, l, "move"), style: { cursor: "move" } })}
            onPointerDown={() => setSelectedId(null)} onPointerMove={onMove} onPointerUp={endDrag} onPointerCancel={endDrag}>
            {selected && <Selection layer={selected} scale={area.scale} onStart={startDrag} />}
          </Mockup>
          <p className="px-4 pb-4 text-center text-sm">
            {layers.length ? "Drag to move. Pull the corner to resize, the top handle to rotate." : "Nothing here yet. Add text, a shape or an image, or begin with a starter."}
          </p>
        </section>

        <section className="panel p-4 xl:order-1" aria-label="Tools">
          <div className="mb-4 grid grid-cols-5 gap-1 xl:grid-cols-3" role="group" aria-label="Tool">
            {TOOLS.map(([k, label, icon]) => (
              <button key={k} aria-pressed={tool === k} onClick={() => setTool(k)} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-ctl text-[13px] font-semibold ${tool === k ? "bg-ink text-white" : "hover:bg-mist"}`}>
                <Icon name={icon} />{label}
              </button>
            ))}
          </div>
          {tool === "product" && (
            <div className="space-y-5">
              <div className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5 xl:grid-cols-2">
                {items.map((i) => (
                  <button key={i.slug} aria-pressed={i._id === item._id} onClick={() => chooseItem(i)} className={`rounded-ctl border-2 p-1.5 text-[13px] font-semibold ${i._id === item._id ? "border-ink" : "border-transparent hover:border-line"}`}>
                    <span className="block rounded p-1.5" style={{ background: TILE[i.mockup] }}><Mockup type={i.mockup} color={i.colors[0].hex} /></span>
                    <span className="mt-1 block leading-tight">{i.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {tool === "text" && (
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(FONTS).map(([k, f]) => (
                <button key={k} onClick={() => add({ type: "text", text: "Your text", font: k, size: 18, arc: 0 })} className="min-h-14 rounded-ctl border border-line px-2 text-lg hover:border-ink" style={{ fontFamily: f.css, fontWeight: f.weight }}>{f.label}</button>
              ))}
            </div>
          )}
          {tool === "shapes" && (
            <div className="grid grid-cols-5 gap-2 xl:grid-cols-3">
              {Object.entries(SHAPES).map(([k, s]) => (
                <button key={k} aria-label={`Add ${s.label}`} title={s.label} onClick={() => add({ type: "shape", shape: k, size: 50, color: "#f0492e" })} className="aspect-square rounded-ctl border border-line p-3 hover:border-ink">
                  <svg viewBox="-55 -55 110 110" aria-hidden="true"><path d={s.d} fill="#1b1b18" /></svg>
                </button>
              ))}
            </div>
          )}
          {tool === "image" && (
            <label className="block rounded-ctl border-2 border-dashed border-edge p-6 text-center hover:border-ink"
              onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}>
              <Icon name="image" size={28} className="mx-auto mb-2" />
              <span className="link">{uploading ? "Uploading" : "Choose an image"}</span>
              <span className="mt-2 block text-sm text-soft">PNG, JPG or WebP up to 8 MB. A clear background looks best.</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={uploading} onChange={(e) => { upload(e.target.files[0]); e.target.value = ""; }} />
            </label>
          )}
          {tool === "starters" && (
            <div className="grid grid-cols-3 gap-2 xl:grid-cols-2">
              {TEMPLATES.map((t) => (
                <button key={t.id} onClick={() => { commit(templateLayers(t.id).map((l) => ({ ...l, id: uid() }))); setSelectedId(null); }} className="rounded-ctl border border-line p-1 text-[13px] font-semibold hover:border-ink">
                  <span className="block rounded" style={{ background: t.ink === "dark" ? "#24252a" : "#f4f4f1" }}>
                    <Mockup type={item.mockup} color={t.ink === "dark" ? "#3a3b42" : "#ffffff"} layers={templateLayers(t.id)} />
                  </span>
                  <span className="block py-1">{t.name}</span>
                </button>
              ))}
              <p className="col-span-full text-sm text-soft">A starter replaces your current design. Undo brings it back.</p>
            </div>
          )}
        </section>

        <section className="panel p-4 xl:order-3" aria-label="Settings">
          <div className="mb-5 grid grid-cols-2 rounded-ctl bg-mist p-1" role="group" aria-label="Settings view">
            {[["design", "Design"], ["listing", "Listing"]].map(([k, label]) => (
              <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-9 rounded-[5px] font-semibold ${tab === k ? "bg-white" : "text-soft hover:text-ink"}`}>{label}</button>
            ))}
          </div>

          {tab === "design" && (
            <div className="space-y-5">
              {selected ? (
                <>
                  {selected.type === "text" && (
                    <>
                      <Field label="Text" value={selected.text} maxLength={80} onFocus={mark} onChange={(e) => live({ text: e.target.value })} onBlur={() => !selected.text.trim() && remove()} />
                      <Field label="Font">
                        {(id) => (
                          <select id={id} className="field" value={selected.font} onChange={(e) => patch({ font: e.target.value })}>
                            {Object.entries(FONTS).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
                          </select>
                        )}
                      </Field>
                      <Slider label="Curve" min={-100} max={100} value={selected.arc} onStart={mark} onChange={(arc) => live({ arc })} />
                    </>
                  )}
                  <Slider label="Size" min={4} max={200} value={Math.round(selected.size)} onStart={mark} onChange={(size) => live({ size })} />
                  <Slider label="Rotation" min={-180} max={180} value={selected.rotation} suffix="°" onStart={mark} onChange={(rotation) => live({ rotation })} />
                  {selected.type !== "image" && (
                    <div>
                      <p className="mb-2 text-sm font-semibold">Ink color</p>
                      <div className="flex flex-wrap gap-2">
                        {INKS.map((c) => (
                          <button key={c} aria-label={`Ink ${c}`} aria-pressed={selected.color === c} onClick={() => patch({ color: c })} className={`size-8 rounded-full border border-ink/25 ${selected.color === c ? "outline-2 outline-offset-2 outline-ink" : ""}`} style={{ background: c }} />
                        ))}
                        <label className="relative grid size-8 place-items-center rounded-full border border-dashed border-ink" title="Custom color">
                          <Icon name="plus" size={16} /><span className="sr-only">Custom color</span>
                          <input type="color" value={selected.color} onPointerDown={mark} onChange={(e) => live({ color: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" />
                        </label>
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-4 gap-1 border-t border-line pt-4">
                    <button className="btn btn-quiet" onClick={() => reorder(1)} aria-label="Bring forward" title="Bring forward"><Icon name="up" /></button>
                    <button className="btn btn-quiet" onClick={() => reorder(-1)} aria-label="Send backward" title="Send backward"><Icon name="down" /></button>
                    <button className="btn btn-quiet" onClick={() => add({ ...selected, id: uid(), x: selected.x + 6, y: selected.y + 6 })} aria-label="Duplicate" title="Duplicate"><Icon name="copy" /></button>
                    <button className="btn btn-quiet text-tomato" onClick={remove} aria-label="Delete" title="Delete"><Icon name="trash" /></button>
                  </div>
                  <button className="btn btn-plain w-full" onClick={() => patch({ x: 0 })}>Center horizontally</button>
                </>
              ) : (
                <div>
                  <p className="mb-2 text-sm font-semibold">Layers</p>
                  {layers.length ? (
                    <ul className="space-y-1">
                      {[...layers].reverse().map((l) => (
                        <li key={l.id}>
                          <button onClick={() => setSelectedId(l.id)} className="flex min-h-10 w-full items-center gap-3 rounded-ctl px-2 text-left hover:bg-mist">
                            <Icon name={l.type === "shape" ? "shapes" : l.type} size={18} />
                            <span className="truncate">{l.type === "text" ? l.text : l.type === "shape" ? SHAPES[l.shape].label : "Image"}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-soft">Select something on the product to edit it here.</p>}
                </div>
              )}
              <ColorPicker item={item} colors={colors} preview={preview} onToggle={toggleColor} />
            </div>
          )}

          {tab === "listing" && (
            <div className="space-y-5">
              <Field label="Product name" value={details.title} maxLength={100} onChange={(e) => { setDirty(true); setDetails({ ...details, title: e.target.value }); }} placeholder="Sunday Club Tee" />
              <Field label="Description (optional)">
                {(id) => <textarea id={id} rows={4} maxLength={2000} className="field" value={details.description} onChange={(e) => { setDirty(true); setDetails({ ...details, description: e.target.value }); }} />}
              </Field>
              <Field label="Your price (USD)" type="number" min="1" step="0.01" inputMode="decimal" value={details.price} onChange={(e) => { setDirty(true); setDetails({ ...details, price: e.target.value }); }} />
              <dl className="num space-y-1.5 rounded-ctl bg-mist p-4">
                <div className="flex justify-between"><dt>Cost to make</dt><dd>{money(cost)}</dd></div>
                <div className="flex justify-between"><dt>Shipping, first item</dt><dd>{money(item.shippingCents)}</dd></div>
                <div className={`flex justify-between border-t border-line pt-1.5 font-bold ${margin - item.shippingCents < 0 ? "text-tomato" : "text-brand-dark"}`}><dt>You keep</dt><dd>{money(margin - item.shippingCents)}</dd></div>
              </dl>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Listed in</legend>
                {stores.length ? stores.map((s) => (
                  <label key={s._id} className="flex min-h-10 items-center gap-3">
                    <input type="checkbox" className="size-4.5 accent-brand" checked={details.stores.includes(s._id)} onChange={(e) => { setDirty(true); setDetails({ ...details, stores: e.target.checked ? [...details.stores, s._id] : details.stores.filter((x) => x !== s._id) }); }} />
                    {s.name}<span className="text-sm text-soft">{PLATFORM[s.platform]}</span>
                  </label>
                )) : <p className="text-soft">No stores connected yet. You can add one later.</p>}
              </fieldset>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Slider({ label, value, onChange, onStart, suffix = "", ...range }) {
  return (
    <label className="block">
      <span className="flex justify-between text-sm font-semibold"><span>{label}</span><span className="num">{value}{suffix}</span></span>
      <input type="range" {...range} value={value} onPointerDown={onStart} onKeyDown={onStart} onChange={(e) => onChange(+e.target.value)} className="mt-1.5 w-full accent-brand" />
    </label>
  );
}

function ColorPicker({ item, colors, preview, onToggle }) {
  return (
    <div className="border-t border-line pt-4">
      <p className="mb-2 text-sm font-semibold">Product colors you will sell</p>
      <div className="flex flex-wrap gap-2">
        {item.colors.map((c) => {
          const on = colors.includes(c.name);
          return (
            <button key={c.name} onClick={() => onToggle(c.name)} aria-pressed={on} title={c.name} aria-label={c.name}
              className={`grid size-9 place-items-center rounded-full border border-ink/25 ${preview === c.name ? "outline-2 outline-offset-2 outline-ink" : ""}`} style={{ background: c.hex, color: isDark(c.hex) ? "#fff" : "#1b1b18" }}>
              {on && <Icon name="check" size={16} />}
            </button>
          );
        })}
      </div>
      <p className="mt-2.5 text-sm text-soft">Showing {preview}. Click a checked color twice to stop selling it.</p>
    </div>
  );
}
