import { variantSku } from "./products.js";

// Etsy's category ids: [adults and everything else, kids]. From /seller-taxonomy/nodes.
const TAXONOMY = {
  tee: [482, 11170], longsleeve: [482, 11170], tank: [481, 11172], sweatshirt: [2202, 2203], hoodie: [1853, 1854], joggers: [471, 493],
  bodysuit: [2124], cap: [25], tote: [190], mug: [1062], poster: [2078], canvas: [2078], cushion: [1017], phone: [873], notebook: [326],
  bottle: [1070], candle: [1005], blanket: [913], mousepad: [2006], sticker: [1326], postcard: [1312], apron: [12643], ornament: [1857], keychain: [165],
};
// Etsy's two free-form variations. They take any name and any value.
const COLOR = 513;
const SIZE = 514;
const SIZE_NAME = { phone: "Phone model", candle: "Scent", notebook: "Pages" };

export function taxonomyId(item) {
  const [main, kids = main] = TAXONOMY[item.mockup];
  return item.departments.length === 1 && item.departments[0] === "kids" ? kids : main;
}

/** Etsy allows letters, numbers and punctuation, and only one each of % : & and +. */
export function cleanTitle(title) {
  const seen = new Set();
  return title
    .replace(/[^\p{L}\p{Nd}\p{P}\p{Sm}\p{Zs}™©®]/gu, "")
    .replace(/[%:&+]/g, (c) => (seen.has(c) ? "" : (seen.add(c), c)))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
}

/** "2-4" to [2, 4]. */
export const leadDays = (item) => {
  const [min, max = min] = String(item.leadDays).split("-").map(Number);
  return [min, max];
};

export function listingText(product, item) {
  const [min, max] = leadDays(item);
  return {
    title: cleanTitle(product.title) || item.title,
    description: [
      product.description || item.description,
      item.details.map((d) => `- ${d}`).join("\n"),
      `Printed to order in ${min === max ? min : `${min} to ${max}`} days, then shipped.`,
    ].filter(Boolean).join("\n\n"),
  };
}

/** Every color and size with its own SKU. This is what lets orders find their way back to the product. */
export function listingInventory(product, item, price, readinessStateId) {
  const colors = item.colors.filter((c) => product.colors.includes(c.name));
  const byColor = colors.length > 1;
  const bySize = item.sizes.length > 1;
  const value = (property_id, property_name, v) => ({ property_id, property_name, scale_id: null, value_ids: [], values: [v] });
  const properties = [byColor && COLOR, bySize && SIZE].filter(Boolean);
  return {
    products: colors.flatMap((c) => item.sizes.map((s) => ({
      sku: variantSku(product, c.name, s.name),
      property_values: [byColor && value(COLOR, "Color", c.name), bySize && value(SIZE, SIZE_NAME[item.mockup] ?? "Size", s.name)].filter(Boolean),
      // Printed to order, so there is no real stock. 999 is the most Etsy takes.
      offerings: [{ price, quantity: 999, is_enabled: true, readiness_state_id: readinessStateId }],
    }))),
    price_on_property: [],
    quantity_on_property: [],
    sku_on_property: properties,
    readiness_state_on_property: [],
  };
}

/** Links each color's photo to that color, from what Etsy returned for the inventory. */
export function variationImages(inventory, imageIds) {
  const out = new Map();
  for (const p of inventory.products ?? []) {
    const v = p.property_values?.find((x) => x.property_id === COLOR);
    const image_id = imageIds[v?.values?.[0]];
    if (image_id && v.value_ids?.[0]) out.set(v.value_ids[0], { property_id: COLOR, value_id: v.value_ids[0], image_id });
  }
  return [...out.values()];
}
