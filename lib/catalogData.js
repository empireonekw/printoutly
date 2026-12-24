// The starting catalog. The seed script loads it, and the homepage falls back to it when the database is offline.
const C = {
  white: ["White", "#ffffff"], ink: ["Ink", "#24252a"], sand: ["Sand", "#e6dcc8"], forest: ["Forest", "#24523f"],
  sky: ["Sky", "#a9cbe8"], rose: ["Rose", "#eeb4bd"], navy: ["Navy", "#25335c"], marigold: ["Marigold", "#f2b632"],
  brick: ["Brick", "#a63d2f"], natural: ["Natural", "#f1e9d8"], heather: ["Heather", "#b9bcc1"],
};
const colors = (...k) => k.map((n) => ({ name: C[n][0], hex: C[n][1] }));
const wear = (...big) => ["S", "M", "L", "XL", ...big].map((name) => ({ name, extraCents: name === "2XL" ? 200 : name === "3XL" ? 350 : 0 }));
const one = (...names) => names.map((n) => (Array.isArray(n) ? { name: n[0], extraCents: n[1] } : { name: n, extraCents: 0 }));

const items = [
  ["classic-tee", "Classic tee", "T-shirts", "tee", 895, 475, 2600, "2-4", colors("white", "ink", "sand", "forest", "sky", "rose", "marigold", "navy"), wear("2XL", "3XL"), "Midweight ringspun cotton with a clean, true-to-size fit.", ["180 gsm ringspun cotton", "Side seamed", "Direct-to-garment print"]],
  ["long-sleeve", "Long sleeve tee", "Long sleeves", "longsleeve", 1290, 525, 3400, "2-4", colors("white", "ink", "forest", "heather", "brick"), wear("2XL"), "The classic tee with ribbed cuffs, for cooler months.", ["190 gsm cotton", "Ribbed cuffs", "Direct-to-garment print"]],
  ["crew-sweatshirt", "Crew sweatshirt", "Sweatshirts", "sweatshirt", 1790, 695, 4400, "3-5", colors("heather", "ink", "sand", "forest", "rose", "navy"), wear("2XL"), "Brushed fleece that holds its shape wash after wash.", ["300 gsm brushed fleece", "Ribbed collar and hem", "Direct-to-garment print"]],
  ["pullover-hoodie", "Pullover hoodie", "Hoodies", "hoodie", 2190, 795, 5200, "3-5", colors("ink", "heather", "forest", "marigold", "sky", "white"), wear("2XL"), "Heavy fleece, a lined hood and a roomy front pocket.", ["320 gsm fleece", "Double-lined hood", "Direct-to-garment print"]],
  ["canvas-tote", "Canvas tote", "Bags", "tote", 790, 425, 2200, "2-4", colors("natural", "ink", "forest"), one("One size"), "A sturdy everyday bag that carries groceries and good taste.", ["340 gsm cotton canvas", "38 x 42 cm", "Screen-grade print"]],
  ["ceramic-mug", "Ceramic mug", "Mugs", "mug", 620, 595, 1800, "2-3", colors("white", "marigold", "navy", "rose"), one("11 oz", ["15 oz", 180]), "Glossy ceramic, printed edge to edge. Dishwasher safe.", ["Dishwasher safe", "Microwave safe", "Sublimation print"]],
  ["art-poster", "Art poster", "Wall art", "poster", 740, 550, 2400, "2-3", colors("white", "natural", "ink", "sky"), one("A3", ["A2", 350], ["50 x 70 cm", 600]), "Matte archival paper with deep, even blacks.", ["200 gsm matte paper", "Archival inks", "Shipped in a tube"]],
  ["throw-cushion", "Throw cushion", "Cushions", "cushion", 1380, 750, 3600, "3-5", colors("natural", "rose", "forest", "marigold", "sky"), one("40 x 40 cm", ["50 x 50 cm", 400]), "Woven linen-feel cover with a hidden zip, insert included.", ["Insert included", "Hidden zip", "Printed both sides"]],
  ["phone-case", "Phone case", "Phone cases", "phone", 860, 395, 2500, "2-3", colors("white", "ink", "sky", "rose", "marigold"), one("iPhone", "iPhone Pro", "Galaxy", "Pixel"), "Slim shock-absorbing case with a print that will not peel.", ["Raised camera edge", "Wireless charging safe", "UV print"]],
  ["spiral-notebook", "Notebook", "Notebooks", "notebook", 690, 450, 1900, "2-4", colors("natural", "marigold", "sky", "brick", "ink"), one("Ruled", "Dotted"), "120 dotted or ruled pages behind a soft-touch cover.", ["120 pages, 90 gsm", "Soft-touch cover", "A5"]],
  ["heavyweight-tee", "Heavyweight tee", "T-shirts", "tee", 1190, 525, 3400, "2-4", colors("ink", "sand", "forest", "brick", "white"), wear("2XL", "3XL"), "A thick, structured tee with a boxy cut.", ["240 gsm cotton", "Boxy fit", "Direct-to-garment print"]],
  ["relaxed-tee", "Relaxed tee", "T-shirts", "tee", 980, 475, 2800, "2-4", colors("rose", "white", "sky", "marigold", "sand"), wear("2XL"), "Soft combed cotton with an easy, slightly cropped fit.", ["165 gsm combed cotton", "Relaxed fit", "Direct-to-garment print"]],
  ["tank-top", "Tank top", "Tank tops", "tank", 850, 450, 2400, "2-4", colors("white", "ink", "heather", "sky", "rose"), wear("2XL"), "A light layer for warm days and the gym bag.", ["150 gsm cotton", "Bound edges", "Direct-to-garment print"]],
  ["relaxed-sweatshirt", "Relaxed sweatshirt", "Sweatshirts", "sweatshirt", 1890, 695, 4600, "3-5", colors("rose", "sand", "sky", "heather"), wear("2XL"), "A roomy crew neck with dropped shoulders.", ["300 gsm fleece", "Dropped shoulder", "Direct-to-garment print"]],
  ["heavyweight-hoodie", "Heavyweight hoodie", "Hoodies", "hoodie", 2690, 850, 6400, "3-5", colors("brick", "ink", "sand", "navy"), wear("2XL", "3XL"), "Dense fleece that stands up on its own.", ["420 gsm fleece", "Double-lined hood", "Direct-to-garment print"]],
  ["fleece-joggers", "Fleece joggers", "Bottoms", "joggers", 1950, 725, 4600, "3-5", colors("heather", "ink", "navy", "forest"), wear("2XL"), "Tapered joggers with pockets, printed on the thigh.", ["300 gsm fleece", "Side pockets", "Transfer print"]],
  ["kids-tee", "Kids tee", "T-shirts", "tee", 750, 425, 2000, "2-4", colors("sky", "white", "marigold", "rose", "forest"), one("4-5 years", "6-7 years", "8-9 years", "10-11 years"), "Soft, hard-wearing cotton in a grown-up range of colors.", ["165 gsm cotton", "Taped neck", "Direct-to-garment print"]],
  ["kids-long-sleeve", "Kids long sleeve", "Long sleeves", "longsleeve", 1050, 450, 2600, "2-4", colors("marigold", "white", "sky", "navy"), one("4-5 years", "6-7 years", "8-9 years", "10-11 years"), "A cosy layer with cuffs that stay put.", ["180 gsm cotton", "Ribbed cuffs", "Direct-to-garment print"]],
  ["kids-sweatshirt", "Kids sweatshirt", "Sweatshirts", "sweatshirt", 1390, 550, 3400, "3-5", colors("rose", "heather", "navy", "forest"), one("4-5 years", "6-7 years", "8-9 years", "10-11 years"), "Brushed inside, tough outside.", ["280 gsm fleece", "Ribbed hem", "Direct-to-garment print"]],
  ["kids-hoodie", "Kids hoodie", "Hoodies", "hoodie", 1590, 595, 3800, "3-5", colors("sky", "marigold", "forest", "heather"), one("4-5 years", "6-7 years", "8-9 years", "10-11 years"), "A warm hoodie with a pocket for treasures.", ["280 gsm fleece", "Lined hood", "Direct-to-garment print"]],
  ["kids-joggers", "Kids joggers", "Bottoms", "joggers", 1350, 550, 3200, "3-5", colors("navy", "heather", "forest"), one("4-5 years", "6-7 years", "8-9 years", "10-11 years"), "Stretchy joggers that keep up.", ["280 gsm fleece", "Elastic waist", "Transfer print"]],
  ["baby-bodysuit", "Baby bodysuit", "Baby clothing", "bodysuit", 790, 395, 2000, "2-4", colors("white", "rose", "sky", "natural"), one("0-3 months", "3-6 months", "6-12 months", "12-18 months"), "Gentle cotton with easy snaps.", ["Combed cotton", "Three snaps", "Direct-to-garment print"]],
  ["dad-cap", "Dad cap", "Hats", "cap", 1090, 475, 2800, "3-5", colors("navy", "ink", "sand", "forest", "rose"), one("One size"), "A low, unstructured cap with an adjustable strap.", ["Cotton twill", "Adjustable strap", "Front panel print"]],
  ["tough-phone-case", "Tough phone case", "Phone cases", "phone", 1190, 425, 3200, "2-3", colors("ink", "navy", "white", "brick"), one("iPhone", "iPhone Pro", "Galaxy", "Pixel"), "Two layers for people who drop things.", ["Dual layer", "Raised edges", "UV print"]],
  ["acrylic-keychain", "Acrylic keychain", "Keychains", "keychain", 390, 350, 1200, "2-3", colors("white", "marigold", "sky", "rose"), one("One size"), "Clear-edged acrylic on a steel ring.", ["3 mm acrylic", "Steel ring", "UV print"]],
  ["desk-mouse-pad", "Mouse pad", "Desk", "mousepad", 580, 450, 1700, "2-3", colors("white", "sky", "natural", "ink"), one("24 x 20 cm", ["80 x 40 cm", 700]), "Smooth cloth top, non-slip base.", ["Cloth top", "Rubber base", "Sublimation print"]],
  ["die-cut-sticker", "Die-cut sticker", "Stickers", "sticker", 180, 295, 450, "2-3", colors("white", "marigold", "sky"), one("5 cm", ["8 cm", 60], ["12 cm", 120]), "Weatherproof vinyl for laptops and lamp posts.", ["Weatherproof vinyl", "Matte finish", "Easy peel"]],
  ["postcard-set", "Postcards, set of 10", "Cards", "postcard", 520, 350, 1500, "2-3", colors("white", "natural", "sky", "rose"), one("A6"), "Thick uncoated card, ready to write on.", ["350 gsm card", "Uncoated back", "Set of 10"]],
  ["steel-bottle", "Steel bottle", "Drinkware", "bottle", 1290, 595, 3200, "3-5", colors("white", "forest", "navy", "rose", "marigold"), one("500 ml", ["750 ml", 250]), "Keeps coffee hot and water cold.", ["Double-wall steel", "Leakproof lid", "UV print"]],
  ["scented-candle", "Scented candle", "Candles", "candle", 990, 595, 2600, "3-5", colors("white", "natural", "forest", "rose"), one("Fig", "Cedar", "Unscented"), "Soy wax in a jar worth keeping.", ["Soy wax", "40 hour burn", "Printed jar"]],
  ["stretched-canvas", "Stretched canvas", "Wall art", "canvas", 1650, 850, 4800, "3-5", colors("white", "natural", "sky"), one("30 x 30 cm", ["50 x 50 cm", 900], ["70 x 70 cm", 1900]), "Cotton canvas on a solid wood frame, ready to hang.", ["Cotton canvas", "Pine frame", "Ready to hang"]],
  ["woven-blanket", "Throw blanket", "Blankets", "blanket", 2790, 950, 6400, "4-6", colors("natural", "forest", "rose", "marigold"), one("130 x 150 cm", ["150 x 200 cm", 900]), "A soft throw with a fringe on two sides.", ["Soft cotton blend", "Fringed ends", "Machine washable"]],
  ["kitchen-apron", "Kitchen apron", "Kitchen", "apron", 1190, 525, 3000, "3-5", colors("natural", "ink", "forest", "brick"), one("One size"), "Sturdy cotton with a wide front pocket.", ["Cotton twill", "Front pocket", "Adjustable neck"]],
  ["ceramic-ornament", "Ceramic ornament", "Decorations", "ornament", 540, 425, 1600, "2-4", colors("white", "brick", "forest", "marigold"), one("One size"), "A keepsake with a ribbon, ready to hang.", ["Glazed ceramic", "Ribbon included", "Printed both sides"]],
];

// slug: [departments, tags]. "pick" is our own choice of good starting points, "new" is recently added.
const PLACE = {
  "classic-tee": ["men women", "pick"],
  "long-sleeve": ["men women", ""],
  "crew-sweatshirt": ["men women", "pick"],
  "pullover-hoodie": ["men women", "pick"],
  "canvas-tote": ["accessories", "pick"],
  "ceramic-mug": ["home", "pick"],
  "art-poster": ["home", "pick"],
  "throw-cushion": ["home", ""],
  "phone-case": ["accessories", "pick"],
  "spiral-notebook": ["accessories", ""],
  "heavyweight-tee": ["men", "new"],
  "tank-top": ["men women", "new"],
  "heavyweight-hoodie": ["men", "new pick"],
  "fleece-joggers": ["men women", "new"],
  "relaxed-tee": ["women", "new pick"],
  "relaxed-sweatshirt": ["women", "new"],
  "kids-tee": ["kids", "pick"],
  "kids-long-sleeve": ["kids", "new"],
  "kids-sweatshirt": ["kids", ""],
  "kids-hoodie": ["kids", "pick"],
  "kids-joggers": ["kids", "new"],
  "baby-bodysuit": ["kids", "new pick"],
  "dad-cap": ["men women accessories", "new pick"],
  "tough-phone-case": ["accessories", "new"],
  "acrylic-keychain": ["accessories", "new"],
  "desk-mouse-pad": ["accessories", ""],
  "die-cut-sticker": ["accessories", "pick"],
  "postcard-set": ["accessories home", ""],
  "steel-bottle": ["accessories home", "new pick"],
  "scented-candle": ["home", "new"],
  "stretched-canvas": ["home", "new pick"],
  "woven-blanket": ["home", "new"],
  "kitchen-apron": ["home", ""],
  "ceramic-ornament": ["home", "new"],
};

export const CATALOG = items.map(
  ([slug, title, category, mockup, baseCents, shippingCents, suggestedCents, leadDays, cols, sizes, description, details], sort) => ({
    slug, title, category, mockup, baseCents, shippingCents, suggestedCents, leadDays, colors: cols, sizes, description, details, sort,
    departments: PLACE[slug][0].split(" "),
    tags: PLACE[slug][1].split(" ").filter(Boolean),
  })
);
