"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Layer } from "@/components/Mockup";

/** Outline and handles around the selected layer, sized from what is really drawn. */
export default function Selection({ layer, scale, onStart }) {
  const ref = useRef(null);
  const [box, setBox] = useState(null);

  useLayoutEffect(() => {
    let live = true;
    const measure = () => {
      if (!live || !ref.current) return;
      const b = ref.current.getBBox();
      setBox((old) => (old && old.x === b.x && old.y === b.y && old.width === b.width && old.height === b.height ? old : { x: b.x, y: b.y, width: b.width, height: b.height }));
    };
    measure();
    document.fonts.ready.then(measure);
    return () => { live = false; };
  }, [layer]);

  const pad = 3 / scale;
  const r = 7 / scale;
  const hit = 16 / scale;
  const handle = (cx, cy, mode, cursor) => (
    <g onPointerDown={(e) => onStart(e, layer, mode)} style={{ cursor }}>
      <circle cx={cx} cy={cy} r={hit} fill="transparent" />
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke="#1f4fd8" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </g>
  );
  return (
    <g transform={`translate(${layer.x} ${layer.y}) rotate(${layer.rotation})`}>
      <g ref={ref} opacity="0" pointerEvents="none"><Layer layer={layer} /></g>
      {box && (
        <>
          <rect x={box.x - pad} y={box.y - pad} width={box.width + pad * 2} height={box.height + pad * 2} fill="transparent" stroke="#1f4fd8" strokeWidth="2" vectorEffect="non-scaling-stroke" style={{ cursor: "move" }} onPointerDown={(e) => onStart(e, layer, "move")} />
          <path d={`M0 ${box.y - pad}V${box.y - 20 / scale}`} stroke="#1f4fd8" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {handle(0, box.y - 24 / scale, "rotate", "grab")}
          {handle(box.x + box.width + pad, box.y + box.height + pad, "resize", "nwse-resize")}
        </>
      )}
    </g>
  );
}
