export const DEPARTMENTS = [
  { id: "men", label: "Men", all: "men's clothing", promo: { title: "Built to stand out", mockup: "hoodie", color: "#a63d2f", design: "loud", bg: "#f7c948", category: "Hoodies" } },
  { id: "women", label: "Women", all: "women's clothing", promo: { title: "Soft layers, strong prints", mockup: "sweatshirt", color: "#eeb4bd", design: "sunday", bg: "#a9cbe8", category: "Sweatshirts" } },
  { id: "kids", label: "Kids", all: "kids' clothing", promo: { title: "Small sizes, big ideas", mockup: "bodysuit", color: "#ffffff", design: "bloom", bg: "#f7b5bf", category: "Baby clothing" } },
  { id: "accessories", label: "Accessories", all: "accessories", promo: { title: "Pocket-sized merch", mockup: "phone", color: "#25335c", design: "star", bg: "#f58a6c", category: "Phone cases" } },
  { id: "home", label: "Home and living", all: "home and living", promo: { title: "Fill a wall", mockup: "canvas", color: "#ffffff", design: "tide", bg: "#9fd0ba", category: "Wall art" } },
];

export const FILTERS = {
  new: { label: "New arrivals", test: (i) => i.tags?.includes("new") },
  pick: { label: "Staff picks", test: (i) => i.tags?.includes("pick") },
  under10: { label: "Under $10 to make", test: (i) => i.baseCents < 1000 },
};

export const inDepartment = (items, id) => items.filter((i) => i.departments?.includes(id));
export const categoriesOf = (items) => [...new Set(items.map((i) => i.category))];

export function catalogUrl(base, { d, c, f, q } = {}) {
  const p = new URLSearchParams(Object.entries({ d, c, f, q }).filter(([, v]) => v));
  return p.size ? `${base}?${p}` : base;
}
