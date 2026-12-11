import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const U = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
const J = (v: unknown) => JSON.stringify(v);

const P = {
  teeMan: "1521572163474-6864f9cf17ab",
  hoodieBack: "1556821840-3a63f95609a7",
  mug: "1514228742587-6b1558fcca3d",
  teeWomanBlack: "1503342217505-b0a15ec3261c",
  teePrinted: "1576566588028-4147f3842f27",
  teeBlackHanger: "1583743814966-8936f5b7be1a",
  teeBlack: "1618354691373-d851c5c3a990",
  sweatWhite: "1620799140408-edc6dcb6d633",
  teeClose: "1529374255404-311a2a4f1fd9",
  capMan: "1622445275576-721325763afe",
  teeManWhite2: "1586790170083-2f9ceadc732d",
  wallArt: "1513519245088-0e12902e5a38",
  teesHangers: "1523381210434-271e8be1f52b",
  teesFolded: "1562157873-818bc0726f68",
  interior: "1524758631624-e2822e304c36",
  teeHangerWhite: "1581655353564-df123a1eb820",
  menHoodies: "1572495641004-28421ae52e52",
  capWhite: "1588850561407-ed78c282e89b",
  tote: "1544816155-12df9643f363",
  phoneHand: "1601593346740-925612772716",
  phone: "1592899677977-9c10ca588bbd",
  pillow: "1584100936595-c0654b55a2e2",
  pillows: "1579656381226-5fc0f0100c3b",
  abstract: "1561214115-f2f134cc4912",
  capGrey: "1521369909029-2afed882baee",
  stickers: "1572375992501-4b0892d50c69",
  floral: "1579783902614-a3fb3927b6a5",
  womanSweat: "1578587018452-892bacefd3f2",
  teeBlack705: "1618354691438-25bc04584c23",
  manBlackTee: "1503341504253-dff4815485f1",
  manPinkTee: "1622470953794-aa9c70b0fb9d",
  teesRack: "1489987707025-afc232f7ea0f",
};

const C = {
  white: { name: "White", hex: "#ffffff" },
  black: { name: "Black", hex: "#1c1c1c" },
  navy: { name: "Navy", hex: "#1f2a44" },
  heather: { name: "Sport Grey", hex: "#b9b9b4" },
  red: { name: "Red", hex: "#c8312f" },
  forest: { name: "Forest Green", hex: "#2f4f3a" },
  sand: { name: "Sand", hex: "#dccfb4" },
  pink: { name: "Light Pink", hex: "#f4c6cf" },
  royal: { name: "Royal", hex: "#2b55b5" },
  maroon: { name: "Maroon", hex: "#5b1f2a" },
  natural: { name: "Natural", hex: "#efe6d2" },
};
const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

async function main() {
  await db.$transaction([
    db.orderItem.deleteMany(), db.order.deleteMany(), db.product.deleteMany(), db.providerOffer.deleteMany(),
    db.blueprint.deleteMany(), db.category.deleteMany(), db.printProvider.deleteMany(), db.transaction.deleteMany(),
    db.upload.deleteMany(), db.store.deleteMany(), db.user.deleteMany(), db.platformSetting.deleteMany(),
  ]);

  const cats = {
    tees: await db.category.create({ data: { name: "T-shirts", slug: "t-shirts", group: "Men", image: U("1574180566232-aaad1b5b8450", 600) } }),
    hoodies: await db.category.create({ data: { name: "Hoodies", slug: "hoodies", group: "Men", image: U("1663573688938-2b3e7ea2ab33", 600) } }),
    sweats: await db.category.create({ data: { name: "Sweatshirts", slug: "sweatshirts", group: "Women", image: U("1671438118257-cefa6c86fd50", 600) } }),
    kids: await db.category.create({ data: { name: "Kids clothing", slug: "kids", group: "Kids", image: U("1611428813653-aa606c998586", 600) } }),
    mugs: await db.category.create({ data: { name: "Mugs", slug: "mugs", group: "Home and Living", image: U("1616241673347-67fb5dfa3167", 600) } }),
    posters: await db.category.create({ data: { name: "Posters", slug: "posters", group: "Home and Living", image: U("1551373884-8a0750074df7", 600) } }),
    canvas: await db.category.create({ data: { name: "Canvas", slug: "canvas", group: "Home and Living", image: U("1583766432613-4e668f167f3f", 600) } }),
    pillows: await db.category.create({ data: { name: "Pillows", slug: "pillows", group: "Home and Living", image: U("1691207699465-603a8be4f7e3", 600) } }),
    totes: await db.category.create({ data: { name: "Tote bags", slug: "tote-bags", group: "Accessories", image: U("1663573690125-d326a87a2535", 600) } }),
    phone: await db.category.create({ data: { name: "Phone cases", slug: "phone-cases", group: "Accessories", image: U("1623393835885-560a7c576aa2", 600) } }),
    hats: await db.category.create({ data: { name: "Hats", slug: "hats", group: "Accessories", image: U("1521369909029-2afed882baee", 600) } }),
    stickers: await db.category.create({ data: { name: "Stickers", slug: "stickers", group: "Accessories", image: U("1589384267710-7a170981ca78", 600) } }),
  };

  const providers = await Promise.all([
    db.printProvider.create({ data: { name: "Inkwell Print Co.", location: "Columbus, Ohio", country: "US", rating: 4.8, productionDays: 1.4 } }),
    db.printProvider.create({ data: { name: "Sunline Prints", location: "Los Angeles, California", country: "US", rating: 4.6, productionDays: 2.1 } }),
    db.printProvider.create({ data: { name: "Maple Press", location: "Toronto, Ontario", country: "CA", rating: 4.7, productionDays: 2.4 } }),
    db.printProvider.create({ data: { name: "Northern Thread", location: "Manchester", country: "UK", rating: 4.5, productionDays: 2.8 } }),
    db.printProvider.create({ data: { name: "PrintHaus", location: "Berlin", country: "DE", rating: 4.6, productionDays: 3.0 } }),
  ]);

  type BP = {
    title: string; brand: string; model: string; description: string; mockupType: string; cat: { id: string };
    image: string; gallery: string[]; colors: { name: string; hex: string }[]; sizes: string[];
    printAreas: string[]; methods: string[]; badges: string[]; features: string[]; base: number; ship: number;
  };
  const apparelFeatures = ["Branded inserts", "Neck labels", "Gift messages"];
  const blueprints: BP[] = [
    { title: "Unisex Jersey Short Sleeve Tee", brand: "Loomcraft", model: "LC 3001", mockupType: "tee", cat: cats.tees,
      description: "A lightweight, retail-fit tee made from 100% Airlume combed and ring-spun cotton. Side-seamed with a classic crew neckline, tear-away label and a soft hand feel that sells.",
      image: P.teeMan, gallery: [P.teeClose, P.teeHangerWhite, P.teeWomanBlack, P.manBlackTee], colors: [C.white, C.black, C.navy, C.heather, C.red, C.forest, C.sand, C.pink, C.royal],
      sizes: APPAREL_SIZES, printAreas: ["Front side", "Back side", "Sleeve left", "Sleeve right"], methods: ["DTG", "Embroidery"], badges: ["Bestseller"], features: apparelFeatures, base: 895, ship: 475 },
    { title: "Unisex Heavy Cotton Tee", brand: "Northline", model: "NL 5000", mockupType: "tee", cat: cats.tees,
      description: "The everyday workhorse. Medium-weight 5.3 oz cotton, tubular construction and a taped neck and shoulders for durability. A reliable pick for bold prints.",
      image: P.teeBlack, gallery: [P.teeBlackHanger, P.teeBlack705, P.manBlackTee], colors: [C.black, C.white, C.navy, C.maroon, C.heather, C.forest],
      sizes: APPAREL_SIZES, printAreas: ["Front side", "Back side"], methods: ["DTG"], badges: ["Bestseller"], features: apparelFeatures, base: 719, ship: 475 },
    { title: "Unisex Garment-Dyed T-shirt", brand: "Loomcraft", model: "LC 1717", mockupType: "tee", cat: cats.tees,
      description: "Garment-dyed, ring-spun cotton with a relaxed fit and a lived-in feel from the first wear. Every piece has a subtle, vintage color character.",
      image: P.manPinkTee, gallery: [P.teesHangers, P.teesRack], colors: [C.pink, C.sand, C.forest, C.navy, C.white],
      sizes: ["S", "M", "L", "XL", "2XL"], printAreas: ["Front side", "Back side"], methods: ["DTG"], badges: ["Color added"], features: apparelFeatures, base: 1349, ship: 475 },
    { title: "Unisex Heavy Blend Hooded Sweatshirt", brand: "Northline", model: "NL 18500", mockupType: "hoodie", cat: cats.hoodies,
      description: "A cozy 50/50 cotton-polyester hoodie with a double-lined hood, matching drawcord and a spacious kangaroo pocket. Made to keep warm and look sharp.",
      image: P.hoodieBack, gallery: [P.menHoodies], colors: [C.black, C.heather, C.navy, C.forest, C.maroon, C.white, C.sand],
      sizes: ["S", "M", "L", "XL", "2XL", "3XL"], printAreas: ["Front side", "Back side", "Sleeve left", "Sleeve right"], methods: ["DTG", "Embroidery"], badges: ["Bestseller"], features: apparelFeatures, base: 1986, ship: 739 },
    { title: "Unisex Heavy Blend Crewneck Sweatshirt", brand: "Northline", model: "NL 18000", mockupType: "sweatshirt", cat: cats.sweats,
      description: "A medium-heavy 50/50 blend crewneck with a classic fit, double-needle stitching and ribbed knit collar. Soft inside, durable outside.",
      image: P.womanSweat, gallery: [P.sweatWhite, P.menHoodies], colors: [C.white, C.sand, C.heather, C.black, C.navy, C.forest, C.pink, C.maroon],
      sizes: ["S", "M", "L", "XL", "2XL", "3XL"], printAreas: ["Front side", "Back side", "Sleeve left", "Sleeve right"], methods: ["DTG", "Embroidery"], badges: ["Bestseller"], features: apparelFeatures, base: 1787, ship: 739 },
    { title: "Kids Heavy Cotton Tee", brand: "Northline", model: "NL 5000B", mockupType: "tee", cat: cats.kids,
      description: "Durable, comfy tees for kids made from 100% cotton with a seamless collar and taped shoulders.",
      image: P.teesFolded, gallery: [P.teesRack], colors: [C.white, C.black, C.royal, C.red, C.pink, C.heather],
      sizes: ["XS", "S", "M", "L", "XL"], printAreas: ["Front side", "Back side"], methods: ["DTG"], badges: [], features: apparelFeatures, base: 789, ship: 475 },
    { title: "Ceramic Mug 11oz", brand: "Generic brand", model: "Ceramic", mockupType: "mug", cat: cats.mugs,
      description: "A glossy white ceramic mug that is microwave and dishwasher safe. Sublimation printing gives vivid, wrap-around color that lasts.",
      image: P.mug, gallery: [P.interior], colors: [C.white, C.black], sizes: ["11oz", "15oz"], printAreas: ["Front side"], methods: ["Sublimation"], badges: ["Bestseller"], features: ["Gift messages"], base: 469, ship: 699 },
    { title: "Matte Vertical Posters", brand: "Generic brand", model: "Matte 175gsm", mockupType: "poster", cat: cats.posters,
      description: "Museum-grade matte paper posters printed with fade-resistant inks. Available in dozens of sizes for every wall.",
      image: P.wallArt, gallery: [P.interior, P.abstract], colors: [C.white], sizes: ['8″ x 10″', '11″ x 14″', '12″ x 18″', '18″ x 24″', '24″ x 36″'], printAreas: ["Front side"], methods: ["Giclée"], badges: ["Bestseller", "Personalization Pick"], features: [], base: 496, ship: 599 },
    { title: "Canvas Gallery Wraps", brand: "Generic brand", model: "1.25″ wrap", mockupType: "canvas", cat: cats.canvas,
      description: "Gallery-wrapped canvas on a solid pine frame. Ready to hang, with a mirrored edge and a fade-resistant finish.",
      image: P.floral, gallery: [P.interior, P.abstract], colors: [C.white], sizes: ['8″ x 10″', '12″ x 16″', '16″ x 20″', '24″ x 36″'], printAreas: ["Front side"], methods: ["Giclée"], badges: [], features: [], base: 1650, ship: 899 },
    { title: "Spun Polyester Square Pillow", brand: "Generic brand", model: "Polyester", mockupType: "pillow", cat: cats.pillows,
      description: "Soft spun-polyester pillow with a double-sided print and a concealed zipper. Insert included.",
      image: P.pillow, gallery: [P.pillows], colors: [C.white], sizes: ['14″ x 14″', '16″ x 16″', '18″ x 18″', '20″ x 20″'], printAreas: ["Front side", "Back side"], methods: ["Sublimation"], badges: [], features: [], base: 1495, ship: 799 },
    { title: "Cotton Canvas Tote Bag", brand: "Generic brand", model: "Canvas 12oz", mockupType: "tote", cat: cats.totes,
      description: "Sturdy 100% cotton canvas tote with reinforced handles. Perfect for markets, books and everyday carry.",
      image: P.tote, gallery: [], colors: [C.natural, C.black], sizes: ["One size"], printAreas: ["Front side", "Back side"], methods: ["DTG"], badges: [], features: ["Gift messages"], base: 1150, ship: 549 },
    { title: "Tough Phone Cases", brand: "Generic brand", model: "Dual-layer", mockupType: "phonecase", cat: cats.phone,
      description: "Dual-layer protection with a polycarbonate shell and a shock-absorbing TPU lining. Glossy or matte finish.",
      image: P.phoneHand, gallery: [P.phone], colors: [C.white], sizes: ["iPhone 15", "iPhone 15 Pro", "iPhone 16", "iPhone 16 Pro", "Galaxy S24"], printAreas: ["Front side"], methods: ["Sublimation"], badges: [], features: [], base: 1199, ship: 449 },
    { title: "Dad Hat with Leather Patch", brand: "Generic brand", model: "Unstructured", mockupType: "cap", cat: cats.hats,
      description: "Low-profile unstructured cap with an adjustable strap. Embroidered front panel for a premium finish.",
      image: P.capWhite, gallery: [P.capMan, P.capGrey], colors: [C.white, C.black, C.heather, C.navy, C.sand], sizes: ["One size"], printAreas: ["Front side"], methods: ["Embroidery"], badges: ["Color added"], features: [], base: 1325, ship: 599 },
    { title: "Kiss-Cut Stickers", brand: "Generic brand", model: "Vinyl", mockupType: "sticker", cat: cats.stickers,
      description: "Durable vinyl stickers cut to the shape of your design with a printed border. Great for laptops and bottles.",
      image: P.stickers, gallery: [], colors: [C.white], sizes: ['2″ x 2″', '3″ x 3″', '4″ x 4″', '6″ x 6″'], printAreas: ["Front side"], methods: ["Digital print"], badges: ["Bestseller"], features: [], base: 145, ship: 199 },
  ];

  const bpRecords: Awaited<ReturnType<typeof db.blueprint.create>>[] = [];
  for (const [i, b] of blueprints.entries()) {
    const rec = await db.blueprint.create({
      data: {
        title: b.title, brand: b.brand, model: b.model, description: b.description, mockupType: b.mockupType, categoryId: b.cat.id,
        image: U(b.image), gallery: J(b.gallery.map((g) => U(g))), colors: J(b.colors), sizes: J(b.sizes),
        printAreas: J(b.printAreas), methods: J(b.methods), badges: J(b.badges), features: J(b.features),
        offers: {
          create: providers.slice(0, 3 + (i % 3)).map((p, k) => ({ providerId: p.id, price: b.base + k * 85 + (k === 0 ? 0 : 40), shipping: b.ship + k * 50 })),
        },
      },
    });
    bpRecords.push(rec);
  }

  const pw = (s: string) => bcrypt.hashSync(s, 10);
  const admin = await db.user.create({ data: { name: "Platform Admin", email: "admin@printoutly.com", passwordHash: pw("admin123"), role: "ADMIN" } });
  const seller = await db.user.create({ data: { name: "Demo Seller", email: "seller@printoutly.com", passwordHash: pw("seller123"), role: "SELLER", walletBalance: 5000 } });
  const seller2 = await db.user.create({ data: { name: "Maya Studio", email: "maya@printoutly.com", passwordHash: pw("seller123"), role: "SELLER", walletBalance: 12000, plan: "PREMIUM" } });
  const customer = await db.user.create({ data: { name: "Alex Rivera", email: "customer@printoutly.com", passwordHash: pw("customer123"), role: "CUSTOMER" } });
  void admin;

  const settings = J({ shipFrom: { name: "Demo Seller", address: "123 Market St", city: "Austin", state: "TX", zip: "73301", country: "US" }, orderApproval: "AUTOMATIC", routing: false, tracking: "AUTOMATIC", branding: { color: "#1d2b22" }, giftMessages: true, gpsr: "EU" });
  const popup = await db.store.create({ data: { userId: seller.id, name: "Good Vibes Supply", slug: "good-vibes", channel: "POPUP", settings } });
  const mayaStore = await db.store.create({ data: { userId: seller2.id, name: "Maya Studio Prints", slug: "maya-studio", channel: "POPUP", settings } });

  const layerImg = (src: string, w = 60) => ({ id: Math.random().toString(36).slice(2), kind: "image", src, x: 50, y: 42, w, rot: 0 });
  const layerTxt = (text: string, color: string, y = 78, size = 9) => ({ id: Math.random().toString(36).slice(2), kind: "text", text, x: 50, y, size, color, font: "Archivo Black", rot: 0 });

  const mk = async (userId: string, storeId: string, bpIdx: number, title: string, design: object, colors: string[], price: number, status = "PUBLISHED", personalizable = false) => {
    const bp = bpRecords[bpIdx];
    const offer = await db.providerOffer.findFirstOrThrow({ where: { blueprintId: bp.id }, orderBy: { price: "asc" } });
    const sizes = JSON.parse(bp.sizes) as string[];
    return db.product.create({
      data: { userId, storeId, blueprintId: bp.id, providerId: offer.providerId, title, description: `${title}. Designed with love and printed on demand just for you.`, tags: "gift, trending, print on demand",
        design: J(design), colors: J(colors), sizes: J(sizes), retailPrice: price, status, personalizable },
    });
  };
  const p1 = await mk(seller.id, popup.id, 0, "Sunshine State of Mind Tee", { "Front side": [layerImg("/graphics/sun.svg"), layerTxt("STATE OF MIND", "#1d2b22")] }, ["White", "Sand", "Light Pink"], 2499);
  const p2 = await mk(seller.id, popup.id, 3, "Mountain Escape Hoodie", { "Front side": [layerImg("/graphics/mountains.svg", 64), layerTxt("ESCAPE THE ORDINARY", "#ffffff", 80, 7)] }, ["Black", "Navy", "Forest Green"], 4499);
  const p3 = await mk(seller.id, popup.id, 6, "But First, Coffee Mug", { "Front side": [layerImg("/graphics/coffee.svg", 40), layerTxt("BUT FIRST, COFFEE", "#6b4226", 80, 10)] }, ["White"], 1699);
  const p4 = await mk(seller.id, popup.id, 4, "Bloom Where You're Planted Crewneck", { "Front side": [layerImg("/graphics/flower.svg", 45), layerTxt("BLOOM", "#c8312f", 78, 14)] }, ["Sand", "White", "Light Pink"], 3999, "PUBLISHED", true);
  const p5 = await mk(seller.id, popup.id, 7, "Ocean Wave Poster", { "Front side": [layerImg("/graphics/wave.svg", 80), layerTxt("CATCH THE WAVE", "#2b7bb9", 85, 8)] }, ["White"], 1999, "DRAFT");
  const p6 = await mk(seller2.id, mayaStore.id, 1, "Lightning Bolt Tee", { "Front side": [layerImg("/graphics/bolt.svg", 50)] }, ["Black", "White"], 2299);
  await mk(seller2.id, mayaStore.id, 10, "Heart Tote", { "Front side": [layerImg("/graphics/heart.svg", 50), layerTxt("LOVE LOCAL", "#1c1c1c")] }, ["Natural"], 2499);

  const addr = J({ line1: "742 Evergreen Terrace", city: "Springfield", state: "OR", zip: "97477", country: "US", phone: "+1 555 0100" });
  const mkOrder = async (n: number, sellerId: string, storeId: string, items: { p: typeof p1; color: string; size: string; qty: number }[], status: string, source = "POPUP", daysAgo = 1, cust = customer) => {
    let retail = 0, cost = 0;
    const rows = [];
    for (const it of items) {
      const off = await db.providerOffer.findFirstOrThrow({ where: { blueprintId: it.p.blueprintId, providerId: it.p.providerId } });
      retail += it.p.retailPrice * it.qty; cost += off.price * it.qty;
      rows.push({ productId: it.p.id, color: it.color, size: it.size, quantity: it.qty, retailPrice: it.p.retailPrice, cost: off.price });
    }
    const created = new Date(Date.now() - daysAgo * 86400000);
    return db.order.create({
      data: { number: `#${10480 + n}`, storeId, sellerId, customerId: cust?.id, customerName: cust?.name ?? "Jordan Lee", customerEmail: cust?.email ?? "jordan@example.com",
        address: addr, source, status, retailTotal: retail, productionCost: cost, shippingCost: 475, createdAt: created,
        tracking: ["SHIPPED", "DELIVERED"].includes(status) ? `9400 1000 0000 ${1000 + n}` : null, carrier: ["SHIPPED", "DELIVERED"].includes(status) ? "USPS" : null,
        sentToProductionAt: ["IN_PRODUCTION", "READY_TO_SHIP", "SHIPPED", "DELIVERED"].includes(status) ? created : null,
        items: { create: rows } },
    });
  };
  await mkOrder(1, seller.id, popup.id, [{ p: p1, color: "White", size: "M", qty: 2 }], "DELIVERED", "POPUP", 12);
  await mkOrder(2, seller.id, popup.id, [{ p: p2, color: "Black", size: "L", qty: 1 }, { p: p3, color: "White", size: "11oz", qty: 1 }], "SHIPPED", "ETSY", 5);
  await mkOrder(3, seller.id, popup.id, [{ p: p4, color: "Sand", size: "S", qty: 1 }], "IN_PRODUCTION", "POPUP", 2);
  await mkOrder(4, seller.id, popup.id, [{ p: p3, color: "White", size: "15oz", qty: 3 }], "ON_HOLD", "MANUAL", 0);
  await mkOrder(5, seller2.id, mayaStore.id, [{ p: p6, color: "Black", size: "XL", qty: 1 }], "READY_TO_SHIP", "POPUP", 3);
  void p5;

  await db.transaction.createMany({ data: [
    { userId: seller.id, type: "TOPUP", amount: 10000, description: "Wallet top-up (card •••• 4242)" },
    { userId: seller.id, type: "CHARGE", amount: -1790, description: "Production charge for order #10481" },
    { userId: seller.id, type: "CHARGE", amount: -3210, description: "Production charge for order #10482" },
    { userId: seller2.id, type: "TOPUP", amount: 12000, description: "Wallet top-up" },
  ] });

  await db.platformSetting.createMany({ data: [
    { key: "platformFeePercent", value: "0" },
    { key: "premiumMonthly", value: "2999" },
    { key: "premiumDiscountPercent", value: "20" },
    { key: "announcement", value: "Get up to 20% off all products with Printoutly Premium." },
  ] });

  console.log("Seeded. Logins: admin@printoutly.com/admin123 · seller@printoutly.com/seller123 · customer@printoutly.com/customer123");
}

main().finally(() => db.$disconnect());
