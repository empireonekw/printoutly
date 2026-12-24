// Turns a product drawing on the page into a JPG, fonts and artwork included.
const SIZE = 2000;

const dataUrl = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("An image in this design could not be loaded.");
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
};

/** An SVG used as an image cannot see the page's fonts, so the ones it uses go inside it. */
async function fontCss(families) {
  const rules = [];
  for (const sheet of document.styleSheets) {
    let list;
    try { list = sheet.cssRules; } catch { continue; } // another site's stylesheet
    for (const rule of list) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      if (!families.has(rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim())) continue;
      const url = /url\(["']?([^"')]+)["']?\)/.exec(rule.style.getPropertyValue("src"))?.[1];
      if (!url) continue;
      const src = await dataUrl(new URL(url, sheet.href || document.baseURI));
      const get = (p) => rule.style.getPropertyValue(p);
      rules.push(`@font-face{font-family:${get("font-family")};font-weight:${get("font-weight") || "normal"};${get("unicode-range") ? `unicode-range:${get("unicode-range")};` : ""}src:url(${src})}`);
    }
  }
  return rules.join("");
}

export async function mockupJpg(svg, background) {
  const copy = svg.cloneNode(true);
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", SIZE);
  copy.setAttribute("height", SIZE);
  const families = new Set();
  const live = svg.querySelectorAll("text");
  copy.querySelectorAll("text").forEach((t, i) => {
    const { fontFamily } = getComputedStyle(live[i]);
    t.style.fontFamily = fontFamily;
    fontFamily.split(",").forEach((f) => families.add(f.replace(/["']/g, "").trim()));
  });
  for (const image of copy.querySelectorAll("image")) image.setAttribute("href", await dataUrl(image.getAttribute("href")));
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = await fontCss(families);
  copy.prepend(style);

  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, SIZE, SIZE);
    const pad = SIZE * 0.06;
    ctx.drawImage(img, pad, pad, SIZE - 2 * pad, SIZE - 2 * pad);
    return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The picture could not be drawn."))), "image/jpeg", 0.92));
  } finally {
    URL.revokeObjectURL(url);
  }
}
