// Design model shared by the editor, the mockup renderer and the API. No server-only imports here.

export const FONTS = {
  grotesk: { label: "Grotesk", css: "var(--font-sans)", weight: 800 },
  slab: { label: "Slab", css: "var(--font-slab)", weight: 400 },
  bungee: { label: "Signage", css: "var(--font-bungee)", weight: 400 },
  fat: { label: "Didone", css: "var(--font-fat)", weight: 400 },
  script: { label: "Script", css: "var(--font-script)", weight: 400 },
  marker: { label: "Marker", css: "var(--font-marker)", weight: 400 },
  mono: { label: "Mono", css: "var(--font-mono)", weight: 700 },
};

// Drawn in a -50..50 box.
const star = (points, inner) =>
  "M" +
  Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : 50;
    const a = (Math.PI * i) / points - Math.PI / 2;
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  }).join("L") +
  "Z";
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

export const SHAPES = {
  circle: { label: "Circle", d: dot(0, 0, 50) },
  star: { label: "Star", d: star(5, 21) },
  burst: { label: "Burst", d: star(16, 34) },
  flower: {
    label: "Flower",
    d: Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI * i) / 3;
      return dot(+(30 * Math.cos(a)).toFixed(2), +(30 * Math.sin(a)).toFixed(2), 19);
    }).join("") + dot(0, 0, 20),
  },
  heart: { label: "Heart", d: "M0 44C-70 -4 -44 -44 -20 -42C-8 -41 -2 -33 0 -26C2 -33 8 -41 20 -42C44 -44 70 -4 0 44Z" },
  bolt: { label: "Bolt", d: "M10 -50L-32 8H-4L-12 50L32 -12H4Z" },
  arch: { label: "Arch", d: "M-50 38V12A50 50 0 0 1 50 12V38H32V12A32 32 0 0 0 -32 12V38ZM-20 38V12A20 20 0 0 1 20 12V38Z" },
  wave: {
    label: "Waves",
    d: [-26, 0, 26].map((y) => `M-50 ${y}q12.5 -18 25 0t25 0t25 0t25 0v9q-12.5 18 -25 0t-25 0t-25 0t-25 0Z`).join(""),
  },
  checker: {
    label: "Checker",
    d: Array.from({ length: 16 }, (_, i) => [i % 4, Math.floor(i / 4)])
      .filter(([x, y]) => (x + y) % 2 === 0)
      .map(([x, y]) => `M${-50 + x * 25} ${-50 + y * 25}h25v25h-25Z`)
      .join(""),
  },
};

const HEX = /^#[0-9a-f]{6}$/i;
const IMAGE_SRC = /^(\/api\/uploads\/[a-f0-9]{32}\.(png|jpg|webp)|https:\/\/res\.cloudinary\.com\/[\w\-./]+)$/;
const clamp = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);

/** Rebuilds layers from known fields only. Runs on the server before saving. */
export function sanitizeLayers(input) {
  if (!Array.isArray(input)) return [];
  const out = [];
  for (const l of input.slice(0, 30)) {
    if (!l || typeof l !== "object") continue;
    const base = {
      id: typeof l.id === "string" ? l.id.slice(0, 40) : String(out.length),
      type: l.type,
      x: clamp(l.x, -200, 200, 0),
      y: clamp(l.y, -200, 200, 0),
      size: clamp(l.size, 4, 300, 30),
      rotation: clamp(l.rotation, -180, 180, 0),
    };
    const color = HEX.test(l.color) ? l.color : "#1b1b18";
    if (l.type === "text" && typeof l.text === "string" && l.text.trim()) {
      out.push({ ...base, color, text: l.text.slice(0, 80), font: FONTS[l.font] ? l.font : "grotesk", arc: clamp(l.arc, -100, 100, 0) });
    } else if (l.type === "shape" && Object.hasOwn(SHAPES, l.shape)) {
      out.push({ ...base, color, shape: l.shape });
    } else if (l.type === "image" && IMAGE_SRC.test(l.src)) {
      out.push({ ...base, src: l.src, aspect: clamp(l.aspect, 0.05, 20, 1) });
    }
  }
  return out;
}

const T = (text, y, size, color, font, more) => ({ type: "text", text, x: 0, y, size, color, font, rotation: 0, arc: 0, ...more });
const S = (shape, y, size, color, more) => ({ type: "shape", shape, x: 0, y, size, color, rotation: 0, ...more });

export const TEMPLATES = [
  { id: "sunday", name: "Sunday Club", ink: "light", layers: [S("arch", -10, 74, "#f0492e"), S("circle", 7, 16, "#f7c948"), T("SUNDAY CLUB", 44, 14, "#1b1b18", "slab")] },
  { id: "tide", name: "Slow Tide", ink: "light", layers: [S("circle", -14, 62, "#f7c948"), S("wave", 14, 66, "#1f4fd8"), T("slow tide", 58, 20, "#1f4fd8", "script")] },
  { id: "loud", name: "Loud & Local", ink: "dark", layers: [T("LOUD", -22, 32, "#f7c948", "bungee"), T("& LOCAL", 8, 21, "#ffffff", "bungee"), S("bolt", 44, 30, "#f0492e")] },
  { id: "bloom", name: "Bloom Dept.", ink: "any", layers: [S("flower", -10, 62, "#f49ab4"), S("circle", -10, 18, "#f7c948"), T("BLOOM DEPT.", 42, 13, "#0f6b55", "mono")] },
  { id: "race", name: "Race Day", ink: "light", layers: [S("checker", -16, 52, "#1b1b18", { rotation: -8 }), T("Race Day", 34, 22, "#f0492e", "marker", { rotation: -8 })] },
  { id: "star", name: "Night Shift", ink: "dark", layers: [S("burst", -4, 80, "#f0492e"), T("night", -10, 22, "#ffffff", "fat"), T("shift", 9, 22, "#ffffff", "fat")] },
];

export const templateLayers = (id) =>
  TEMPLATES.find((t) => t.id === id).layers.map((l, i) => ({ ...l, id: `${id}-${i}` }));
