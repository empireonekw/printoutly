import type { Layer } from "@/lib/utils";

/** Geometry for each product type in a 400x440 viewBox. */
type Area = { x: number; y: number; w: number; h: number };
type Shape = { body: string; extra?: string; detail?: string; areas: Record<string, Area>; fixedColor?: string };

const TEE_BODY = "M128 42 L168 28 Q200 58 232 28 L272 42 L362 104 L326 160 L292 138 L292 414 L108 414 L108 138 L74 160 L38 104 Z";
const LONG_BODY = "M128 46 L168 32 Q200 60 232 32 L272 46 L330 90 L372 330 L334 344 L296 170 L296 404 L104 404 L104 170 L66 344 L28 330 L70 90 Z";

export const SHAPES: Record<string, Shape> = {
  tee: {
    body: TEE_BODY,
    detail: "M168 28 Q200 66 232 28 M108 390 L292 390",
    areas: { "Front side": { x: 140, y: 100, w: 120, h: 160 }, "Back side": { x: 140, y: 90, w: 120, h: 170 }, "Sleeve left": { x: 62, y: 104, w: 34, h: 30 }, "Sleeve right": { x: 304, y: 104, w: 34, h: 30 } },
  },
  sweatshirt: {
    body: LONG_BODY,
    detail: "M168 32 Q200 70 232 32 M104 384 L296 384 M66 330 L28 316 M334 330 L372 316",
    areas: { "Front side": { x: 142, y: 110, w: 116, h: 150 }, "Back side": { x: 142, y: 96, w: 116, h: 170 }, "Sleeve left": { x: 54, y: 150, w: 30, h: 60 }, "Sleeve right": { x: 316, y: 150, w: 30, h: 60 } },
  },
  hoodie: {
    body: LONG_BODY,
    extra: "M150 40 Q140 -6 200 -4 Q260 -6 250 40 Q228 78 200 80 Q172 78 150 40 Z",
    detail: "M200 80 L200 110 M190 82 l-4 40 M210 82 l4 40 M140 300 L260 300 L272 370 L128 370 Z M104 384 L296 384",
    areas: { "Front side": { x: 146, y: 130, w: 108, h: 120 }, "Back side": { x: 142, y: 100, w: 116, h: 170 }, "Sleeve left": { x: 54, y: 150, w: 30, h: 60 }, "Sleeve right": { x: 316, y: 150, w: 30, h: 60 } },
  },
  mug: {
    body: "M96 100 Q96 88 108 88 L292 88 Q304 88 304 100 L304 380 Q304 400 284 400 L116 400 Q96 400 96 380 Z",
    extra: "M304 150 Q370 150 370 230 Q370 310 304 310 L304 280 Q340 280 340 230 Q340 180 304 180 Z",
    detail: "M96 100 Q200 116 304 100",
    areas: { "Front side": { x: 116, y: 130, w: 168, h: 240 } },
  },
  poster: {
    body: "M80 28 L320 28 L320 412 L80 412 Z",
    areas: { "Front side": { x: 94, y: 42, w: 212, h: 356 } },
  },
  canvas: {
    body: "M74 50 L326 50 L326 390 L74 390 Z",
    detail: "M326 50 L338 58 L338 398 L82 398 L74 390",
    areas: { "Front side": { x: 74, y: 50, w: 252, h: 340 } },
  },
  pillow: {
    body: "M70 80 Q200 60 330 80 Q350 220 330 360 Q200 380 70 360 Q50 220 70 80 Z",
    areas: { "Front side": { x: 86, y: 92, w: 228, h: 256 }, "Back side": { x: 86, y: 92, w: 228, h: 256 } },
  },
  tote: {
    body: "M80 150 L320 150 L330 420 L70 420 Z",
    extra: "M130 150 Q130 40 170 40 L180 40 Q150 50 150 150 Z M270 150 Q270 40 230 40 L220 40 Q250 50 250 150 Z",
    areas: { "Front side": { x: 112, y: 190, w: 176, h: 190 }, "Back side": { x: 112, y: 190, w: 176, h: 190 } },
  },
  phonecase: {
    body: "M130 30 Q110 30 110 54 L110 396 Q110 420 134 420 L266 420 Q290 420 290 396 L290 54 Q290 30 266 30 Z",
    detail: "M128 48 h58 v62 h-58 Z",
    areas: { "Front side": { x: 110, y: 30, w: 180, h: 390 } },
  },
  cap: {
    // front view of an unstructured dad hat: low rounded crown, curved brim below
    body: "M58 292 C52 196 110 118 200 112 C290 118 348 196 342 292 Q200 270 58 292 Z",
    extra: "M194 112 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 Z M46 290 Q200 262 354 290 C378 300 372 330 344 342 Q200 312 56 342 C28 330 22 300 46 290 Z",
    detail: "M200 118 L200 276 M200 118 C150 150 120 210 116 282 M200 118 C250 150 280 210 284 282 M62 302 Q200 276 338 302 M70 316 Q200 292 330 316 M150 160 a3 3 0 1 0 0.1 0 M250 160 a3 3 0 1 0 0.1 0",
    areas: { "Front side": { x: 138, y: 168, w: 124, h: 84 } },
  },
  sticker: {
    body: "M200 40 Q350 40 360 200 Q350 380 200 390 Q50 380 40 200 Q50 40 200 40 Z",
    areas: { "Front side": { x: 74, y: 74, w: 252, h: 282 } },
    fixedColor: "#ffffff",
  },
};

export function shapeFor(type: string) { return SHAPES[type] ?? SHAPES.tee; }
export function areaFor(type: string, area: string) {
  const s = shapeFor(type);
  return s.areas[area] ?? s.areas["Front side"];
}

function isDark(hex: string) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 < 110;
}

export function LayerSvg({ layer, a }: { layer: Layer; a: Area }) {
  const cx = a.x + (layer.x / 100) * a.w;
  const cy = a.y + (layer.y / 100) * a.h;
  if (layer.kind === "image") {
    const w = (layer.w / 100) * a.w;
    return (
      <image href={layer.src} x={cx - w / 2} y={cy - w / 2} width={w} height={w} preserveAspectRatio="xMidYMid meet"
        transform={`rotate(${layer.rot} ${cx} ${cy})`} />
    );
  }
  const fs = (layer.size / 100) * a.w;
  return (
    <text x={cx} y={cy} fontSize={fs} fill={layer.color} textAnchor="middle" dominantBaseline="middle"
      style={{ fontFamily: `${layer.font}, var(--font-display), sans-serif`, fontWeight: 900 }}
      transform={`rotate(${layer.rot} ${cx} ${cy})`}>{layer.text}</text>
  );
}

export default function Mockup({
  type, color = "#ffffff", layers = [], area = "Front side", showArea = false, className = "", bg = "rgb(var(--mock))", children,
}: {
  type: string; color?: string; layers?: Layer[]; area?: string; showArea?: boolean; className?: string; bg?: string; children?: React.ReactNode;
}) {
  const s = shapeFor(type);
  const a = areaFor(type, area);
  const fill = s.fixedColor ?? color;
  const dark = isDark(fill);
  const uid = `m${type}${fill.replace("#", "")}${area.replace(/\W/g, "")}`;
  const stroke = dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.18)";
  return (
    <svg viewBox="0 0 400 440" className={className} style={{ background: bg }} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${uid}-g`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={dark ? 0.1 : 0.35} />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={dark ? 0.35 : 0.12} />
        </linearGradient>
        <clipPath id={`${uid}-c`}><rect x={a.x} y={a.y} width={a.w} height={a.h} /></clipPath>
        <filter id={`${uid}-s`} x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="8" floodOpacity="0.18" /></filter>
      </defs>
      <g filter={`url(#${uid}-s)`}>
        {s.extra && <path d={s.extra} fill={fill} stroke={stroke} strokeWidth="1.5" />}
        <path d={s.body} fill={fill} stroke={stroke} strokeWidth="1.5" />
      </g>
      {s.extra && <path d={s.extra} fill={`url(#${uid}-g)`} />}
      <path d={s.body} fill={`url(#${uid}-g)`} />
      {s.detail && <path d={s.detail} fill="none" stroke={stroke} strokeWidth="2" />}
      {type === "mug" && <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="none" />}
      <g clipPath={`url(#${uid}-c)`} style={{ mixBlendMode: dark ? "normal" : "multiply" }}>
        {layers.map((l) => <LayerSvg key={l.id} layer={l} a={a} />)}
      </g>
      {showArea && <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="none" stroke={dark ? "#fff" : "#1d2b22"} strokeOpacity="0.55" strokeDasharray="5 4" />}
      {children}
    </svg>
  );
}
