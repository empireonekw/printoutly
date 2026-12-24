"use client";

import { useId } from "react";
import { FONTS, SHAPES } from "@/lib/design";
import { AREAS, isDark } from "@/lib/mockups";

const SLEEVED = "M142 58C160 76 240 76 258 58L306 78Q324 87 330 112L368 316L326 326L300 186V340Q300 348 292 348H108Q100 348 100 340V186L74 326L32 316L70 112Q76 87 94 78Z";

/** Flat drawings. `line` is a translucent seam colour, `shade` a flat shadow. */
const BODIES = {
  tee: (c, line, shade) => (
    <>
      <path fill={c} d="M140 60C160 80 240 80 260 60L316 84Q324 88 328 95L368 166L318 194L300 166V344Q300 352 292 352H108Q100 352 100 344V166L82 194L32 166L72 95Q76 88 84 84Z" />
      <path fill={shade} d="M300 166V344Q300 352 292 352H268Q286 270 282 150ZM100 166L110 240L106 344L100 344Z" />
      <path fill={shade} d="M140 60C160 80 240 80 260 60L254 57C236 70 164 70 146 57Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M133 63C156 95 244 95 267 63M100 166L96 122M300 166L304 122M40 160L88 187M360 160L312 187M102 343H298" />
    </>
  ),
  longsleeve: (c, line, shade) => (
    <>
      <path fill={c} d={SLEEVED} />
      <path fill={shade} d="M300 186V340Q300 348 292 348H268Q286 270 284 160ZM330 112L368 316L352 320L316 110Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M135 61C156 92 244 92 265 61M100 186L95 120M300 186L305 120M36 296L78 306M364 296L322 306M102 339H298" />
    </>
  ),
  sweatshirt: (c, line, shade) => (
    <>
      <path fill={c} d={SLEEVED} />
      <path fill={shade} d="M300 186V340Q300 348 292 348H268Q286 270 284 160ZM330 112L368 316L352 320L316 110ZM100 322H300V340Q300 348 292 348H108Q100 348 100 340ZM37 288L79 298L74 326L32 316ZM363 288L321 298L326 326L368 316Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M128 64C152 100 248 100 272 64M192 91L200 104L208 91M100 186L95 120M300 186L305 120M100 322H300M37 288L79 298M363 288L321 298" />
    </>
  ),
  hoodie: (c, line, shade) => (
    <>
      <path fill={c} d="M140 84C126 20 274 20 260 84L306 98Q324 104 330 126L368 320L326 330L300 196V346Q300 354 292 354H108Q100 354 100 346V196L74 330L32 320L70 126Q76 104 94 98Z" />
      <path fill={shade} d="M154 88C146 38 254 38 246 88C236 114 214 122 200 128C186 122 164 114 154 88Z" />
      <path fill={shade} d="M300 196V346Q300 354 292 354H268Q286 280 284 170ZM330 126L368 320L352 324L316 124ZM142 262H258L278 318H122ZM100 330H300V346Q300 354 292 354H108Q100 354 100 346ZM37 294L79 304L74 330L32 320ZM363 294L321 304L326 330L368 320Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M140 84C148 118 182 128 200 134C218 128 252 118 260 84M142 262H258L278 318H122ZM100 196L95 132M300 196L305 132M100 330H300M37 294L79 304M363 294L321 304" />
      <path fill="none" stroke={line} strokeWidth="4" strokeLinecap="round" d="M184 126V164M216 126V158" />
    </>
  ),
  tote: (c, line, shade) => (
    <>
      <path fill="none" stroke={c} strokeWidth="15" d="M148 158V96Q148 46 200 46Q252 46 252 96V158" />
      <path fill="none" stroke={shade} strokeWidth="15" d="M148 158V96Q148 46 200 46Q252 46 252 96V158" />
      <path fill={c} d="M92 140H308L318 352Q318 360 310 360H90Q82 360 82 352Z" />
      <path fill={shade} d="M308 140L318 352Q318 360 310 360H284Q300 260 290 140Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M91 156H309M140 140V172H156V140M244 140V172H260V140" />
    </>
  ),
  mug: (c, line, shade) => (
    <>
      <path fill="none" stroke={c} strokeWidth="24" d="M272 152H302Q340 152 340 208T302 264H268" />
      <path fill="none" stroke={shade} strokeWidth="24" d="M272 152H302Q340 152 340 208T302 264H268" />
      <path fill={c} d="M76 104H280V292Q280 328 244 328H112Q76 328 76 292Z" />
      <path fill={shade} d="M280 104V292Q280 328 244 328H222Q256 322 256 284V104Z" />
      <ellipse cx="178" cy="104" rx="102" ry="20" fill={c} />
      <ellipse cx="178" cy="104" rx="92" ry="14" fill="rgb(27 27 24 / .22)" />
      <path fill="none" stroke={line} strokeWidth="2" d="M76 104A102 20 0 0 0 280 104" />
    </>
  ),
  poster: (c, line) => (
    <>
      <path fill="rgb(27 27 24 / .14)" d="M96 50H316V366H96Z" />
      <path fill={c} d="M90 42H310V358H90Z" />
      <path fill="none" stroke={line} strokeWidth="1.5" d="M90 42H310V358H90Z" />
    </>
  ),
  cushion: (c, line, shade) => (
    <>
      <path fill={c} d="M62 62Q200 92 338 62Q308 200 338 338Q200 308 62 338Q92 200 62 62Z" />
      <path fill={shade} d="M338 62Q308 200 338 338Q200 308 62 338Q200 292 284 306Q296 200 338 62Z" />
      <path fill="none" stroke={line} strokeWidth="2" strokeDasharray="5 5" d="M76 76Q200 101 324 76Q299 200 324 324Q200 299 76 324Q101 200 76 76Z" />
    </>
  ),
  phone: (c, line, shade) => (
    <>
      <rect x="122" y="28" width="156" height="344" rx="32" fill={c} />
      <path fill={shade} d="M246 28Q278 28 278 60V340Q278 372 246 372H236Q264 366 264 336V64Q264 34 236 28Z" />
      <rect x="138" y="44" width="62" height="66" rx="18" fill="#24252a" />
      <g fill="#4b4d56"><circle cx="156" cy="63" r="10" /><circle cx="156" cy="91" r="10" /><circle cx="182" cy="77" r="10" /></g>
      <rect x="123" y="29" width="154" height="342" rx="31" fill="none" stroke={line} strokeWidth="2" />
    </>
  ),
  notebook: (c, line, shade) => (
    <>
      <path fill="rgb(27 27 24 / .14)" d="M100 54H322V364H100Z" />
      <rect x="94" y="46" width="222" height="308" rx="8" fill={c} />
      <path fill={shade} d="M94 54Q94 46 102 46H122V354H102Q94 354 94 346Z" />
      <path fill="none" stroke="#3b3c42" strokeWidth="5" strokeLinecap="round" d={Array.from({ length: 13 }, (_, i) => `M82 ${68 + i * 22}H108`).join("")} />
      <path fill="none" stroke={line} strokeWidth="1.5" d="M122 46V354" />
    </>
  ),
  tank: (c, line, shade) => (
    <>
      <path fill={shade} d="M150 50H250C246 84 224 104 200 104S154 84 150 50Z" />
      <path fill={c} d="M126 48H152C154 92 174 122 200 122S246 92 248 48H274C272 108 282 140 304 160V344Q304 352 296 352H104Q96 352 96 344V160C118 140 128 108 126 48Z" />
      <path fill={shade} d="M304 160V344Q304 352 296 352H270Q290 270 282 128Q290 148 304 160Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M145 48C148 98 170 130 200 130S252 98 255 48M133 48C136 108 122 146 96 170M267 48C264 108 278 146 304 170M98 343H302" />
    </>
  ),
  joggers: (c, line, shade) => (
    <>
      <path fill={c} d="M126 40H274L300 330L288 362H232L200 170L168 362H112L100 330Z" />
      <path fill={shade} d="M126 40H274L276 66H124ZM101 326H174L168 362H112ZM299 326H226L232 362H288ZM274 66L300 330H280Q280 180 256 66Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M124 66H276M200 66V170M101 326H174M299 326H226M124 78Q128 108 112 128M276 78Q272 108 288 128" />
      <path fill="none" stroke={line} strokeWidth="4" strokeLinecap="round" d="M194 60V100M206 60V94" />
    </>
  ),
  bodysuit: (c, line, shade) => (
    <>
      <path fill={c} d="M146 62C162 84 238 84 254 62L302 84L344 150L302 176L286 154V262C286 296 250 306 238 344H162C150 306 114 296 114 262V154L98 176L56 150L98 84Z" />
      <path fill={shade} d="M286 154V262C286 296 250 306 238 344H216C228 300 264 290 264 150ZM146 62C162 84 238 84 254 62L248 59C234 74 166 74 152 59Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M139 65C158 98 242 98 261 65M114 154L112 122M286 154L288 122M63 144L104 169M337 144L296 169M160 324H240M122 278C136 290 154 304 160 324M278 278C264 290 246 304 240 324" />
      <g fill={line}><circle cx="178" cy="334" r="4" /><circle cx="200" cy="334" r="4" /><circle cx="222" cy="334" r="4" /></g>
    </>
  ),
  cap: (c, line, shade) => (
    <>
      <path fill={c} d="M76 232C70 126 134 78 200 78S330 126 324 232Q200 190 76 232Z" />
      <path fill={shade} d="M200 78C266 78 330 126 324 232L296 224C300 150 266 98 200 78Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M200 78C150 98 124 150 124 217M200 78C250 98 276 150 276 217" />
      <path fill={c} d="M76 232Q200 188 324 232C358 262 366 290 352 304Q200 246 48 304C34 290 42 262 76 232Z" />
      <path fill={shade} d="M76 232Q200 188 324 232C358 262 366 290 352 304Q200 246 48 304C34 290 42 262 76 232Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M76 232Q200 188 324 232M62 268Q200 218 338 268" />
      <ellipse cx="200" cy="78" rx="11" ry="6" fill={c} stroke={line} strokeWidth="2" />
    </>
  ),
  bottle: (c, line, shade) => (
    <>
      <path fill="none" stroke="#3b3c42" strokeWidth="9" d="M176 40V26Q176 18 184 18H216Q224 18 224 26V40" />
      <rect x="158" y="38" width="84" height="44" rx="8" fill="#3b3c42" />
      <path fill={c} d="M164 82H236V96Q264 106 264 136V352Q264 372 244 372H156Q136 372 136 352V136Q136 106 164 96Z" />
      <path fill={shade} d="M236 82V96Q264 106 264 136V352Q264 372 244 372H226Q242 366 242 346V136Q242 110 218 98V82Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M164 96H236M136 350H264" />
    </>
  ),
  candle: (c, line, shade) => (
    <>
      <path fill="#f7c948" d="M200 44C216 66 218 78 210 90Q200 98 190 90C182 78 184 66 200 44Z" />
      <path fill="none" stroke="#3b3c42" strokeWidth="4" strokeLinecap="round" d="M200 86V122" />
      <path fill={c} d="M100 124H300V322Q300 350 272 350H128Q100 350 100 322Z" />
      <path fill={shade} d="M300 124V322Q300 350 272 350H246Q276 344 276 312V124Z" />
      <ellipse cx="200" cy="124" rx="100" ry="19" fill={c} />
      <ellipse cx="200" cy="124" rx="89" ry="13" fill="#f6ecd2" stroke={line} strokeWidth="2" />
      <path stroke="#3b3c42" strokeWidth="4" strokeLinecap="round" d="M200 98V122" />
    </>
  ),
  canvas: (c, line) => (
    <>
      <path fill="rgb(27 27 24 / .3)" d="M318 74L336 90V342H88L74 326H318Z" />
      <path fill={c} d="M66 74H318V326H66Z" />
      <path fill="none" stroke={line} strokeWidth="1.5" d="M66 74H318V326H66ZM318 326L336 342" />
    </>
  ),
  blanket: (c, line, shade) => (
    <>
      <path fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" d={Array.from({ length: 21 }, (_, i) => `M${64 + i * 13.6} 60V340`).join("")} />
      <path fill={c} d="M54 74H346V326H54Z" />
      <path fill={shade} d="M346 74V326H54V310H330V74Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M54 84H346M54 316H346" />
    </>
  ),
  mousepad: (c, line) => (
    <>
      <rect x="46" y="104" width="308" height="206" rx="18" fill="#3b3c42" />
      <rect x="46" y="96" width="308" height="206" rx="18" fill={c} />
      <rect x="52" y="102" width="296" height="194" rx="13" fill="none" stroke={line} strokeWidth="1.5" strokeDasharray="4 4" />
    </>
  ),
  sticker: (c, line) => (
    <>
      <circle cx="204" cy="206" r="150" fill="rgb(27 27 24 / .14)" />
      <path fill={c} d="M200 50A150 150 0 1 0 350 200A150 150 0 0 0 346 166C296 172 240 128 238 55A150 150 0 0 0 200 50Z" />
      <path fill="#fff" stroke={line} strokeWidth="1.5" d="M238 55C240 128 296 172 346 166C318 146 262 92 238 55Z" />
    </>
  ),
  postcard: (c, line) => (
    <>
      <path fill="#fff" stroke={line} strokeWidth="1.5" d="M98 76L356 104L336 288L78 260Z" />
      <path fill="rgb(27 27 24 / .14)" d="M62 116H336V310H62Z" />
      <path fill={c} stroke={line} strokeWidth="1.5" d="M56 110H330V304H56Z" />
    </>
  ),
  apron: (c, line, shade) => (
    <>
      <path fill="none" stroke={shade} strokeWidth="9" d="M150 100C144 20 256 20 250 100M92 206Q56 216 40 262M308 206Q344 216 360 262" />
      <path fill={c} d="M142 92H258C258 150 284 186 318 196V350Q318 360 308 360H92Q82 360 82 350V196C116 186 142 150 142 92Z" />
      <path fill={shade} d="M318 196V350Q318 360 308 360H284Q302 280 294 186ZM138 260H262V324Q262 332 254 332H146Q138 332 138 324Z" />
      <path fill="none" stroke={line} strokeWidth="2" d="M142 104H258M200 260V332M138 260H262V324Q262 332 254 332H146Q138 332 138 324Z" />
    </>
  ),
  ornament: (c, line, shade) => (
    <>
      <path fill="none" stroke="#3b3c42" strokeWidth="4" d="M200 72C176 40 190 18 200 18S224 40 200 72" />
      <rect x="180" y="68" width="40" height="32" rx="5" fill="#f2b632" />
      <circle cx="200" cy="226" r="132" fill={c} />
      <path fill={shade} d="M262 110A132 132 0 1 1 100 312A146 146 0 0 0 262 110Z" />
      <circle cx="200" cy="226" r="131" fill="none" stroke={line} strokeWidth="2" />
    </>
  ),
  keychain: (c, line, shade) => (
    <>
      <circle cx="200" cy="74" r="42" fill="none" stroke="#7d7f87" strokeWidth="9" />
      <rect x="193" y="110" width="14" height="50" rx="7" fill="#7d7f87" />
      <path fill={c} fillRule="evenodd" d="M156 134H244Q272 134 272 162V326Q272 354 244 354H156Q128 354 128 326V162Q128 134 156 134ZM200 144A11 11 0 1 0 200 166A11 11 0 1 0 200 144Z" />
      <path fill={shade} d="M272 162V326Q272 354 244 354H232Q258 348 258 320V162Q258 142 244 134Q272 134 272 162Z" />
      <path fill="none" stroke="#7d7f87" strokeWidth="6" d="M200 128V150" />
      <rect x="129" y="135" width="142" height="218" rx="27" fill="none" stroke={line} strokeWidth="2" />
    </>
  ),
};

export function Layer({ layer }) {
  const pathId = `arc${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (layer.type === "shape") {
    return <path d={SHAPES[layer.shape].d} fill={layer.color} fillRule="nonzero" transform={`scale(${layer.size / 100})`} />;
  }
  if (layer.type === "image") {
    const h = layer.size / layer.aspect;
    return <image href={layer.src} x={-layer.size / 2} y={-h / 2} width={layer.size} height={h} preserveAspectRatio="none" />;
  }
  const font = FONTS[layer.font] ?? FONTS.grotesk;
  const common = { fill: layer.color, fontSize: layer.size, fontWeight: font.weight, textAnchor: "middle", style: { fontFamily: font.css } };
  if (!layer.arc) return <text {...common} dy=".35em">{layer.text}</text>;
  // Never tighter than the text needs to fit on half a circle.
  const r = Math.max(20 + (100 - Math.abs(layer.arc)) * 1.6, (layer.text.length * layer.size * 0.72) / Math.PI);
  const d = layer.arc > 0 ? `M${-r} ${r}A${r} ${r} 0 0 1 ${r} ${r}` : `M${-r} ${-r}A${r} ${r} 0 0 0 ${r} ${-r}`;
  return (
    <>
      <path id={pathId} d={d} fill="none" />
      <text {...common} dy=".35em"><textPath href={`#${pathId}`} startOffset="50%">{layer.text}</textPath></text>
    </>
  );
}

/**
 * A product with a design on it.
 * animateKey: change it to replay the print animation. children: overlay in layer units (used by the editor).
 */
export default function Mockup({ type, color = "#ffffff", layers = [], animateKey, showArea, svgRef, layerProps, children, label, className = "", ...rest }) {
  const clip = `clip${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const a = AREAS[type];
  const dark = isDark(color);
  const line = dark ? "rgb(255 255 255 / .22)" : "rgb(27 27 24 / .16)";
  const [w, h] = [a.w / a.scale, a.h / a.scale];
  return (
    <svg ref={svgRef} viewBox="0 0 400 400" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} {...rest}>
      <defs><clipPath id={clip}><rect x={-w / 2} y={-h / 2} width={w} height={h} /></clipPath></defs>
      {BODIES[type](color, line, dark ? "rgb(0 0 0 / .2)" : "rgb(27 27 24 / .07)")}
      <g transform={`translate(${a.cx} ${a.cy}) scale(${a.scale})`}>
        {showArea && (
          <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke={dark ? "#fff" : "#1b1b18"} strokeOpacity=".55" strokeWidth="1" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
        )}
        <g clipPath={`url(#${clip})`}>
          <g key={animateKey} className={animateKey === undefined ? undefined : "print-pull"}>
            {layers.map((l) => (
              <g key={l.id} transform={`translate(${l.x} ${l.y}) rotate(${l.rotation})`} {...layerProps?.(l)}>
                <Layer layer={l} />
              </g>
            ))}
          </g>
        </g>
        {animateKey !== undefined && layers.length > 0 && (
          <rect key={`s${animateKey}`} className="squeegee" style={{ "--sweep": `${h}px` }} x={-w / 2 - 4} y={-h / 2} width={w + 8} height="4" rx="1" fill="#1b1b18" />
        )}
        {children}
      </g>
    </svg>
  );
}
