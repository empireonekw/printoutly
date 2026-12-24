// Print area for each mockup inside a 400 x 400 drawing. Layers use their own unit
// system centred on the area, so one design fits every product.
const area = (cx, cy, w, h) => ({ cx, cy, w, h, scale: Math.min(w / 110, h / 130) });

export const AREAS = {
  tee: area(200, 205, 134, 170),
  longsleeve: area(200, 200, 130, 165),
  sweatshirt: area(200, 196, 134, 150),
  hoodie: area(200, 194, 124, 116),
  tote: area(200, 250, 160, 170),
  mug: area(178, 212, 150, 160),
  poster: area(200, 200, 200, 290),
  cushion: area(200, 200, 200, 200),
  phone: area(200, 236, 132, 230),
  notebook: area(212, 200, 176, 260),
  tank: area(200, 232, 130, 165),
  joggers: area(157, 158, 56, 68),
  bodysuit: area(200, 192, 120, 130),
  cap: area(200, 146, 108, 84),
  bottle: area(200, 236, 104, 190),
  candle: area(200, 244, 150, 140),
  canvas: area(192, 200, 236, 236),
  blanket: area(200, 200, 230, 220),
  mousepad: area(200, 200, 260, 180),
  sticker: area(200, 200, 186, 200),
  postcard: area(196, 210, 240, 164),
  apron: area(200, 176, 116, 126),
  ornament: area(200, 226, 160, 170),
  keychain: area(200, 252, 104, 140),
};

export const TILE = {
  tee: "#f9d7d3", longsleeve: "#cfe0f5", sweatshirt: "#fbe6a6", hoodie: "#cde4d9", tote: "#f7c948",
  mug: "#cfe0f5", poster: "#f3b9b0", cushion: "#dcd8f0", phone: "#cde4d9", notebook: "#f9d7d3",
  tank: "#fbe6a6", joggers: "#cfe0f5", bodysuit: "#f9d7d3", cap: "#dcd8f0", bottle: "#f7c948", candle: "#cde4d9", canvas: "#cfe0f5",
  blanket: "#f3b9b0", mousepad: "#cde4d9", sticker: "#fbe6a6", postcard: "#dcd8f0", apron: "#cfe0f5", ornament: "#cde4d9", keychain: "#f9d7d3",
};

export const isDark = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 120;
};

/** First catalog item drawn as `type`, or any item if there is none. */
export const byMockup = (items, type) => items.find((i) => i.mockup === type) ?? items[0];
