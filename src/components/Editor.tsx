"use client";
import ThemeToggle from "@/components/ThemeToggle";
import { AlignCenterHorizontal, AlignCenterVertical, ArrowLeft, Check, FolderOpen, Info, Maximize, Redo2, Shapes, Type, Undo2, Upload, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Mockup, { areaFor } from "./Mockup";
import { saveDesign } from "@/app/actions/seller";
import type { Color, Design, Layer } from "@/lib/utils";

type Props = {
  blueprint: { id: string; title: string; brand: string; model: string; image: string; mockupType: string; colors: Color[]; sizes: string[]; printAreas: string[] };
  offers: { providerId: string; name: string; price: number; location: string }[];
  product?: { id: string; design: Design; colors: string[]; sizes: string[]; providerId: string; title: string };
  initialProvider?: string;
  uploads: { id: string; url: string; name: string }[];
  graphics: string[];
};

const FONTS = ["Archivo Black", "Georgia", "Courier New", "Impact", "Brush Script MT", "Arial"];
const ZOOMS = [25, 50, 75, 100, 125, 150, 200, 300];
const BASE = 620; // canvas px width at 100%
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
type Tool = "info" | "upload" | "text" | "library" | "graphics" | null;
type Drag = { mode: "move" | "resize" | "rotate"; id: string; sx: number; sy: number; ox: number; oy: number; cx: number; cy: number; d0: number; a0: number; base: Layer };

export default function Editor({ blueprint, offers, product, initialProvider, uploads: initialUploads, graphics }: Props) {
  const router = useRouter();
  const [design, setDesign] = useState<Design>(product?.design ?? {});
  const designRef = useRef(design);
  const [history, setHistory] = useState<Design[]>([]);
  const [future, setFuture] = useState<Design[]>([]);
  const [area, setArea] = useState(blueprint.printAreas[0] ?? "Front side");
  const areaRef = useRef(area);
  const [selected, setSelected] = useState<string | null>(null);
  const [colors, setColors] = useState<string[]>(product?.colors ?? ([blueprint.colors[0]?.name].filter(Boolean) as string[]));
  const [sizes, setSizes] = useState<string[]>(product?.sizes ?? blueprint.sizes);
  const [activeColor, setActiveColor] = useState(colors[0] ?? blueprint.colors[0]?.name);
  const [provider, setProvider] = useState(product?.providerId ?? initialProvider ?? offers[0]?.providerId);
  const [tool, setTool] = useState<Tool>(product ? null : "info");
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [zoom, setZoom] = useState(100);
  const [uploads, setUploads] = useState(initialUploads);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [variantsOpen, setVariantsOpen] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { areaRef.current = area; }, [area]);

  const layers = design[area] ?? [];
  const sel = layers.find((l) => l.id === selected) ?? null;
  const a = areaFor(blueprint.mockupType, area);
  const hex = blueprint.colors.find((c) => c.name === activeColor)?.hex ?? "#ffffff";
  const offer = offers.find((o) => o.providerId === provider) ?? offers[0];

  // ---- state helpers (always read the latest design via ref, so async callbacks never go stale)
  const apply = (next: Design, record = true) => {
    if (record) { const prev = designRef.current; setHistory((h) => [...h.slice(-50), prev]); setFuture([]); }
    designRef.current = next;
    setDesign(next);
  };
  const cur = () => designRef.current[areaRef.current] ?? [];
  const setLayers = (ls: Layer[], record = true) => apply({ ...designRef.current, [areaRef.current]: ls }, record);
  const patch = (id: string, p: Partial<Layer>, record = true) => setLayers(cur().map((l) => (l.id === id ? ({ ...l, ...p } as Layer) : l)), record);
  const snapshot = () => { const prev = designRef.current; setHistory((h) => [...h.slice(-50), prev]); setFuture([]); };
  const undo = () => { if (!history.length) return; const prev = history[history.length - 1]; setFuture((f) => [designRef.current, ...f]); setHistory((h) => h.slice(0, -1)); designRef.current = prev; setDesign(prev); };
  const redo = () => { if (!future.length) return; const next = future[0]; setHistory((h) => [...h, designRef.current]); setFuture((f) => f.slice(1)); designRef.current = next; setDesign(next); };

  const fitW = 100 * Math.min(1, a.h / a.w); // largest square that fits the print area
  const addImage = (src: string) => { const l: Layer = { id: uid(), kind: "image", src, x: 50, y: 50, w: Math.round(fitW * 0.85), rot: 0 }; setLayers([...cur(), l]); setSelected(l.id); };
  const addText = () => {
    const light = parseInt(hex.slice(1), 16) > 0x888888;
    const l: Layer = { id: uid(), kind: "text", text: "Your text", x: 50, y: 80, size: 12, color: light ? "#1d2b22" : "#ffffff", font: "Archivo Black", rot: 0 };
    setLayers([...cur(), l]); setSelected(l.id);
  };
  const remove = (id: string) => { setLayers(cur().filter((l) => l.id !== id)); setSelected(null); };

  // ---- zoom
  const zoomTo = (z: number) => setZoom(clamp(Math.round(z), 25, 300));
  const zoomStep = (dir: 1 | -1) => {
    const next = dir > 0 ? ZOOMS.find((z) => z > zoom) ?? 300 : [...ZOOMS].reverse().find((z) => z < zoom) ?? 25;
    zoomTo(next);
  };
  // keep the view centered on the same spot when the zoom level changes
  const prevZoom = useRef(zoom);
  useEffect(() => {
    const el = scrollRef.current;
    const r = zoom / prevZoom.current;
    prevZoom.current = zoom;
    if (!el || r === 1) return;
    el.scrollLeft = (el.scrollLeft + el.clientWidth / 2) * r - el.clientWidth / 2;
    el.scrollTop = (el.scrollTop + el.clientHeight / 2) * r - el.clientHeight / 2;
  }, [zoom]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return; // pinch-zoom on trackpads also sets ctrlKey
      e.preventDefault();
      setZoom((z) => clamp(Math.round(z * (e.deltaY < 0 ? 1.1 : 0.9)), 25, 300));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [mode]);

  // ---- keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT") return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && (e.key === "=" || e.key === "+")) { e.preventDefault(); zoomStep(1); return; }
      if (mod && e.key === "-") { e.preventDefault(); zoomStep(-1); return; }
      if (mod && e.key === "0") { e.preventDefault(); zoomTo(100); return; }
      if (!selected) return;
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(selected); }
      if (e.key === "Escape") setSelected(null);
      const step = e.shiftKey ? 5 : 1;
      const l = cur().find((x) => x.id === selected);
      if (!l) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); patch(l.id, { x: l.x - step }); }
      if (e.key === "ArrowRight") { e.preventDefault(); patch(l.id, { x: l.x + step }); }
      if (e.key === "ArrowUp") { e.preventDefault(); patch(l.id, { y: l.y - step }); }
      if (e.key === "ArrowDown") { e.preventDefault(); patch(l.id, { y: l.y + step }); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ---- canvas interaction
  const toSvg = (e: React.PointerEvent) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM()!.inverse());
  };
  const bbox = (l: Layer) => {
    const cx = a.x + (l.x / 100) * a.w, cy = a.y + (l.y / 100) * a.h;
    if (l.kind === "image") { const w = (l.w / 100) * a.w; return { x: cx - w / 2, y: cy - w / 2, w, h: w, cx, cy }; }
    const fs = (l.size / 100) * a.w; const w = Math.max(fs, l.text.length * fs * 0.62);
    return { x: cx - w / 2, y: cy - fs * 0.6, w, h: fs * 1.2, cx, cy };
  };
  const start = (e: React.PointerEvent, l: Layer, m: Drag["mode"]) => {
    e.stopPropagation(); e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setSelected(l.id);
    const p = toSvg(e); const b = bbox(l);
    snapshot();
    drag.current = { mode: m, id: l.id, sx: p.x, sy: p.y, ox: l.x, oy: l.y, cx: b.cx, cy: b.cy,
      d0: Math.max(1, Math.hypot(p.x - b.cx, p.y - b.cy)), a0: Math.atan2(p.y - b.cy, p.x - b.cx), base: l };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toSvg(e);
    if (d.mode === "move") {
      let x = d.ox + ((p.x - d.sx) / a.w) * 100, y = d.oy + ((p.y - d.sy) / a.h) * 100;
      if (Math.abs(x - 50) < 1.5) x = 50; // snap to center
      if (Math.abs(y - 50) < 1.5) y = 50;
      patch(d.id, { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }, false);
    } else if (d.mode === "resize") {
      const f = Math.hypot(p.x - d.cx, p.y - d.cy) / d.d0;
      if (d.base.kind === "image") patch(d.id, { w: clamp(Math.round(d.base.w * f * 10) / 10, 3, 300) } as Partial<Layer>, false);
      else patch(d.id, { size: clamp(Math.round(d.base.size * f * 10) / 10, 2, 80) } as Partial<Layer>, false);
    } else {
      let rot = d.base.rot + ((Math.atan2(p.y - d.cy, p.x - d.cx) - d.a0) * 180) / Math.PI;
      rot = ((Math.round(rot) + 540) % 360) - 180;
      if (e.shiftKey) rot = Math.round(rot / 15) * 15;
      else for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(rot - s) < 4) rot = s;
      patch(d.id, { rot }, false);
    }
  };
  const end = () => { drag.current = null; };

  // ---- upload / save
  async function upload(file: File) {
    setError(""); setUploading(true);
    try {
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok) { setError(j.error || "Upload failed"); return; }
      setUploads((u) => [j, ...u]);
      addImage(j.url);
      setTool(null);
    } catch { setError("Upload failed. Check your connection."); }
    finally { setUploading(false); }
  }

  async function save() {
    setBusy(true); setError("");
    try {
      const { id } = await saveDesign({ productId: product?.id, blueprintId: blueprint.id, providerId: provider, design: JSON.stringify(designRef.current), colors, sizes, title: product?.title });
      router.push(`/app/products/${id}`);
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  const hasDesign = useMemo(() => Object.values(design).some((ls) => ls?.length), [design]);
  const toggle = (list: string[], v: string, set: (x: string[]) => void) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const RAIL: [Tool, React.ReactNode, string][] = [["upload", <Upload key="i" className="h-5 w-5" />, "Upload"], ["text", <Type key="i" className="h-5 w-5" />, "Add text"], ["library", <FolderOpen key="i" className="h-5 w-5" />, "My library"], ["graphics", <Shapes key="i" className="h-5 w-5" />, "Graphics"], ["info", <Info key="i" className="h-5 w-5" />, "Product info"]];
  const hs = 7 * (100 / zoom); // handle size stays constant on screen

  return (
    <div className="flex h-screen flex-col bg-cream">
      <header className="flex h-14 flex-none items-center gap-3 border-b border-ink/10 bg-cream px-3">
        <Link href={product ? `/app/products/${product.id}` : `/app/catalog/${blueprint.id}`} className="btn-ghost" aria-label="Go back"><ArrowLeft className="h-5 w-5" /></Link>
        <button onClick={undo} disabled={!history.length} className="btn-ghost btn-sm" title="Undo (⌘Z)" aria-label="Undo"><Undo2 className="h-4 w-4" /></button>
        <button onClick={redo} disabled={!future.length} className="btn-ghost btn-sm" title="Redo (⇧⌘Z)" aria-label="Redo"><Redo2 className="h-4 w-4" /></button>
        <p className="hidden truncate text-sm font-semibold sm:block">{blueprint.title}</p>
        <ThemeToggle className="ml-auto" />
        <div className="flex overflow-hidden rounded-md border border-ink/15 bg-surface text-sm font-semibold">
          {(["edit", "preview"] as const).map((m) => <button key={m} onClick={() => setMode(m)} className={`px-6 py-2 capitalize ${mode === m ? "bg-ink-soft text-paper" : ""}`}>{m}</button>)}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav className="flex w-[72px] flex-none flex-col items-center gap-1 border-r border-ink/10 bg-cream py-3">
          {RAIL.map(([t, icon, label]) => (
            <button key={label} onClick={() => { if (t === "text") { addText(); setTool(null); } else if (t === "upload") { setTool("upload"); fileRef.current?.click(); } else setTool(tool === t ? null : t); }}
              className={`flex w-16 flex-col items-center gap-1 rounded-md py-2 text-[10px] ${tool === t ? "bg-cream-dark font-semibold" : "hover:bg-cream-dark/60"}`}>
              {icon}{label}
            </button>
          ))}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
        </nav>

        {tool && tool !== "text" && (
          <aside className="w-72 flex-none overflow-y-auto border-r border-ink/10 bg-surface p-5">
            <div className="flex items-center justify-between"><h3 className="font-sans text-base font-bold">{tool === "info" ? "Important product information" : tool === "library" ? "My library" : tool === "graphics" ? "Graphics" : "Upload"}</h3><button onClick={() => setTool(null)} aria-label="Close panel"><X className="h-4 w-4" /></button></div>
            {tool === "info" && (
              <div className="mt-4 space-y-4 text-sm">
                <p className="font-semibold">{blueprint.title}</p>
                <div className="flex gap-3"><img alt="" src={blueprint.image} className="h-24 w-20 rounded object-cover" /><div className="text-xs text-ink-soft"><p>{blueprint.brand} · {blueprint.model}</p><p>Fulfilled by {offer?.name}</p><p>{offer?.location}</p></div></div>
                <div className="rounded-md border border-ink/10 p-3"><p className="font-semibold">Production cost: ${((offer?.price ?? 0) / 100).toFixed(2)}</p><p className="mt-1 text-xs text-ink-muted">Print area: {area}</p></div>
                <div className="rounded-md bg-cream-dark/70 p-3 text-xs"><p className="font-semibold">Product and design guidelines</p><p className="mt-1">Semi-transparencies and gradients may not print as shown. Upload PNG files at 300 DPI for the best results.</p></div>
                <div className="rounded-md bg-cream p-3 text-xs"><p className="font-semibold">Shortcuts</p><p className="mt-1">Drag to move · corner handles to resize · top handle to rotate (hold ⇧ to snap) · arrow keys to nudge · ⌘/Ctrl + scroll to zoom · ⌘Z undo · Delete removes</p></div>
              </div>
            )}
            {tool === "upload" && (
              <div className="mt-4">
                <button onClick={() => fileRef.current?.click()} disabled={uploading} className="grid h-40 w-full place-items-center rounded-lg border-2 border-dashed border-ink/20 text-sm text-ink-soft hover:bg-cream">{uploading ? "Uploading…" : <>Click to upload<br />PNG, JPG, WEBP, SVG · max 8MB</>}</button>
                {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
                {uploads.length > 0 && <p className="mb-2 mt-5 text-xs font-semibold text-ink-muted">Recent uploads</p>}
                <div className="grid grid-cols-3 gap-2">{uploads.slice(0, 9).map((u) => <button key={u.id} onClick={() => addImage(u.url)} className="aspect-square overflow-hidden rounded border border-ink/10 bg-cream p-1 hover:border-ink"><img alt={u.name} src={u.url} className="h-full w-full object-contain" /></button>)}</div>
              </div>
            )}
            {tool === "library" && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {uploads.map((u) => <button key={u.id} onClick={() => addImage(u.url)} className="aspect-square overflow-hidden rounded border border-ink/10 bg-cream p-1 hover:border-ink"><img alt={u.name} src={u.url} className="h-full w-full object-contain" /></button>)}
                {!uploads.length && <p className="col-span-2 text-sm text-ink-muted">Your uploaded files will appear here.</p>}
              </div>
            )}
            {tool === "graphics" && (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {graphics.map((g) => <button key={g} onClick={() => addImage(g)} className="aspect-square rounded border border-ink/10 bg-cream p-2 hover:border-ink"><img alt="" src={g} className="h-full w-full object-contain" /></button>)}
              </div>
            )}
          </aside>
        )}

        <section className="relative flex min-w-0 flex-1 flex-col">
          {mode === "edit" ? (
            <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto" onPointerDown={() => setSelected(null)}>
              <div className="flex min-h-full min-w-full items-center justify-center p-6" style={{ width: "max-content" }}>
                <div style={{ width: `${(BASE * zoom) / 100}px` }} className="flex-none">
                  <Mockup type={blueprint.mockupType} color={hex} layers={layers} area={area} showArea bg="transparent" className="block w-full touch-none select-none">
                    <g ref={(el) => { svgRef.current = el?.ownerSVGElement ?? null; }}>
                      {layers.map((l) => {
                        const b = bbox(l); const on = l.id === selected;
                        const h = { onPointerMove: move, onPointerUp: end, onPointerCancel: end };
                        return (
                          <g key={l.id} transform={`rotate(${l.rot} ${b.cx} ${b.cy})`}>
                            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" stroke={on ? "#2b7bff" : "transparent"} strokeWidth={1.5 * (100 / zoom)}
                              style={{ cursor: "move" }} onPointerDown={(e) => start(e, l, "move")} {...h} />
                            {on && (<>
                              <line x1={b.cx} y1={b.y} x2={b.cx} y2={b.y - hs * 3} stroke="#2b7bff" strokeWidth={1.5 * (100 / zoom)} pointerEvents="none" />
                              <circle cx={b.cx} cy={b.y - hs * 3} r={hs * 0.8} fill="#fff" stroke="#2b7bff" strokeWidth={1.5 * (100 / zoom)} style={{ cursor: "grab" }}
                                onPointerDown={(e) => start(e, l, "rotate")} {...h} />
                              {[[b.x, b.y, "nwse"], [b.x + b.w, b.y, "nesw"], [b.x, b.y + b.h, "nesw"], [b.x + b.w, b.y + b.h, "nwse"]].map(([x, y, c], i) => (
                                <rect key={i} x={(x as number) - hs / 2} y={(y as number) - hs / 2} width={hs} height={hs} fill="#fff" stroke="#2b7bff" strokeWidth={1.5 * (100 / zoom)}
                                  style={{ cursor: `${c}-resize` }} onPointerDown={(e) => start(e, l, "resize")} {...h} />
                              ))}
                            </>)}
                          </g>
                        );
                      })}
                    </g>
                  </Mockup>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-2 gap-4 overflow-auto p-6 lg:grid-cols-3">
              {(colors.length ? colors : [activeColor]).map((c) => blueprint.printAreas.filter((pa) => pa === "Front side" || design[pa]?.length).map((pa) => (
                <div key={c + pa} className="overflow-hidden rounded-lg bg-surface">
                  <Mockup type={blueprint.mockupType} color={blueprint.colors.find((x) => x.name === c)?.hex} layers={design[pa] ?? []} area={pa} className="w-full" />
                  <p className="py-2 text-center text-xs">{c} · {pa}</p>
                </div>
              )))}
            </div>
          )}

          {mode === "edit" && (
            <div className="flex flex-wrap justify-center gap-2 py-3">
              {blueprint.printAreas.map((p) => <button key={p} onClick={() => { setArea(p); setSelected(null); }} className={area === p ? "chip-active" : "chip"}><span className="flex items-center gap-1.5">{p}{design[p]?.length ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : null}</span></button>)}
            </div>
          )}
          <footer className="flex h-14 flex-none items-center gap-1 border-t border-ink/10 bg-cream px-4">
            <button onClick={() => zoomStep(-1)} disabled={zoom <= 25} className="btn-ghost btn-sm text-base" title="Zoom out (⌘−)" aria-label="Zoom out"><ZoomOut className="h-4 w-4" /></button>
            <select value={ZOOMS.includes(zoom) ? zoom : ""} onChange={(e) => zoomTo(+e.target.value)} className="rounded border border-ink/15 bg-surface px-2 py-1 text-sm" aria-label="Zoom level">
              {!ZOOMS.includes(zoom) && <option value="">{zoom}%</option>}
              {ZOOMS.map((z) => <option key={z} value={z}>{z}%</option>)}
            </select>
            <button onClick={() => zoomStep(1)} disabled={zoom >= 300} className="btn-ghost btn-sm text-base" title="Zoom in (⌘+)" aria-label="Zoom in"><ZoomIn className="h-4 w-4" /></button>
            <button onClick={() => zoomTo(100)} className="btn-ghost btn-sm" title="Reset zoom (⌘0)"><span className="flex items-center gap-1"><Maximize className="h-4 w-4" />Fit</span></button>
            {error && <p className="ml-4 text-sm text-red-600">{error}</p>}
            <button onClick={save} disabled={busy || !hasDesign || !colors.length || !sizes.length} title={!hasDesign ? "Add a design first" : ""} className="btn-primary ml-auto px-10">{busy ? "Saving…" : "Save product"}</button>
          </footer>
        </section>

        <aside className="hidden w-80 flex-none overflow-y-auto border-l border-ink/10 bg-surface p-5 lg:block">
          <h3 className="font-sans text-lg font-bold">Variants and layers</h3>
          <div className="mt-4 flex items-center justify-between"><p className="font-semibold">Variants</p><button onClick={() => setVariantsOpen(!variantsOpen)} className="btn-outline btn-sm">{variantsOpen ? "Done" : "Select variants"}</button></div>
          <p className="mt-3 text-sm text-ink-soft">{blueprint.brand} colors</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(variantsOpen ? blueprint.colors : blueprint.colors.filter((c) => colors.includes(c.name))).map((c) => (
              <button key={c.name} title={c.name}
                onClick={() => { if (variantsOpen) toggle(colors, c.name, setColors); setActiveColor(c.name); }}
                className={`relative h-8 w-8 rounded-full border ${activeColor === c.name ? "ring-2 ring-ink ring-offset-2 ring-offset-surface" : "border-ink/20"}`} style={{ background: c.hex }}>
                {variantsOpen && colors.includes(c.name) && <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-ink text-paper"><Check className="h-2.5 w-2.5" strokeWidth={3} /></span>}
              </button>
            ))}
          </div>
          {variantsOpen && (
            <>
              <p className="mt-4 text-sm text-ink-soft">Sizes</p>
              <div className="mt-2 flex flex-wrap gap-1.5">{blueprint.sizes.map((s) => <button key={s} onClick={() => toggle(sizes, s, setSizes)} className={sizes.includes(s) ? "chip-active !px-2.5 !py-1 text-xs" : "chip !px-2.5 !py-1 text-xs"}>{s}</button>)}</div>
            </>
          )}
          <p className="mt-2 text-xs text-ink-muted">{colors.length} colors × {sizes.length} sizes selected</p>
          <label className="label mt-5">Print provider</label>
          <select value={provider} onChange={(e) => setProvider(e.target.value)} className="input">{offers.map((o) => <option key={o.providerId} value={o.providerId}>{o.name}: ${(o.price / 100).toFixed(2)}</option>)}</select>

          <div className="mt-6 border-t border-ink/10 pt-5">
            <p className="font-semibold">Layers · {area}</p>
            {!layers.length && <p className="mt-2 text-sm text-ink-muted">Upload a file, add text or pick a graphic to start designing.</p>}
            <ul className="mt-2 space-y-1">
              {[...layers].reverse().map((l) => (
                <li key={l.id} className={`flex items-center gap-2 rounded px-2 py-1.5 text-sm ${l.id === selected ? "bg-cream-dark" : "hover:bg-cream"}`}>
                  <button onClick={() => setSelected(l.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    {l.kind === "image" ? <img alt="" src={l.src} className="h-7 w-7 flex-none rounded bg-cream object-contain" /> : <span className="grid h-7 w-7 flex-none place-items-center rounded bg-cream font-bold">T</span>}
                    <span className="truncate">{l.kind === "image" ? l.src.split("/").pop() : l.text}</span>
                  </button>
                  <button onClick={() => remove(l.id)} className="text-ink-muted hover:text-red-600" title="Delete layer" aria-label="Delete layer"><X className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          </div>

          {sel && (
            <div className="mt-5 space-y-3 rounded-lg bg-cream p-4 text-sm">
              {sel.kind === "text" && (
                <>
                  <input value={sel.text} onFocus={snapshot} onChange={(e) => patch(sel.id, { text: e.target.value } as Partial<Layer>, false)} className="input" />
                  <div className="flex gap-2">
                    <select value={sel.font} onChange={(e) => patch(sel.id, { font: e.target.value } as Partial<Layer>)} className="input">{FONTS.map((f) => <option key={f}>{f}</option>)}</select>
                    <input type="color" value={sel.color} onFocus={snapshot} onChange={(e) => patch(sel.id, { color: e.target.value } as Partial<Layer>, false)} className="h-10 w-12 flex-none rounded border border-ink/15" />
                  </div>
                  <label className="block">Size {sel.size}<input type="range" min={2} max={80} step={0.5} value={sel.size} onPointerDown={snapshot} onChange={(e) => patch(sel.id, { size: +e.target.value } as Partial<Layer>, false)} className="w-full accent-ink" /></label>
                </>
              )}
              {sel.kind === "image" && <label className="block">Scale {Math.round(sel.w)}%<input type="range" min={3} max={300} value={sel.w} onPointerDown={snapshot} onChange={(e) => patch(sel.id, { w: +e.target.value } as Partial<Layer>, false)} className="w-full accent-ink" /></label>}
              <label className="block">Rotate {sel.rot}°<input type="range" min={-180} max={180} value={sel.rot} onPointerDown={snapshot} onChange={(e) => patch(sel.id, { rot: +e.target.value }, false)} className="w-full accent-ink" /></label>
              <div className="grid grid-cols-2 gap-2">
                {sel.kind === "image" && <button onClick={() => patch(sel.id, { x: 50, y: 50, w: Math.round(fitW), rot: 0 } as Partial<Layer>)} className="btn-outline btn-sm col-span-2">Fit to print area</button>}
                <button onClick={() => patch(sel.id, { x: 50 })} className="btn-outline btn-sm gap-1"><AlignCenterVertical className="h-4 w-4" />Center</button>
                <button onClick={() => patch(sel.id, { y: 50 })} className="btn-outline btn-sm gap-1"><AlignCenterHorizontal className="h-4 w-4" />Middle</button>
                <button onClick={() => { const ls = cur(); const i = ls.findIndex((l) => l.id === sel.id); if (i < ls.length - 1) { const c = [...ls]; [c[i], c[i + 1]] = [c[i + 1], c[i]]; setLayers(c); } }} className="btn-outline btn-sm">Bring forward</button>
                <button onClick={() => { const c = { ...sel, id: uid(), x: sel.x + 4, y: sel.y + 4 } as Layer; setLayers([...cur(), c]); setSelected(c.id); }} className="btn-outline btn-sm">Duplicate</button>
              </div>
              <button onClick={() => remove(sel.id)} className="btn-danger btn-sm w-full">Delete layer</button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
