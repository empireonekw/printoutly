import { byMockup } from "./mockups.js";
import { money } from "./format.js";

// Guides describe what the app really does. If a feature changes, change its guide too.
// `sections` is a function so prices quoted in the text come from the live catalog.
export const GUIDES = [
  {
    slug: "start-a-print-on-demand-shop",
    topic: "Getting started",
    title: "Start a print on demand shop from nothing",
    summary: "Go from an idea to a product people can order, without buying any stock.",
    minutes: 4,
    cover: { type: "tee", color: "#ffffff", design: "sunday", bg: "#f7c948" },
    sections: () => [
      { h: "Choose who it is for", p: ["Dog owners is a crowd. People with elderly greyhounds is a shop. The narrower the group, the easier it is to know what would make them smile, and where to find them.", "Write one sentence: who buys this, and when do they give it or wear it? Keep it next to you while you design."] },
      { h: "Begin with a few products", p: ["Three to five good listings are easier to improve than thirty rushed ones. Pick one thing to wear and one thing for the desk or kitchen, then put the same idea on both."] },
      { h: "Set it up", steps: ["Open a free account.", "Choose a product in the catalog. The price to make it is shown before you start.", "Add your design in the editor, or begin with a starter and change it.", "Pick the colors you will sell and set your price. The editor shows what you keep.", "Save, then add the product to your own shop using its SKUs."] },
      { h: "Order one yourself", p: ["Before you tell anyone, buy one. You will photograph it, feel the fabric and spot anything you want to change. Your own photos also make a listing look like yours."] },
      { h: "Tell ten people", p: ["Your first sales usually come from people one step away from you. Post where your group already talks, show the real product, and ask what they would change."] },
    ],
  },
  {
    slug: "connect-your-store",
    topic: "Selling",
    title: "Connect Shopify, Etsy or WooCommerce",
    summary: "Send orders from your shop to your dashboard, matched to the right product.",
    minutes: 3,
    cover: { type: "tote", color: "#f1e9d8", design: "bloom", bg: "#a9cbe8" },
    sections: () => [
      { h: "What connecting does", p: ["Your shop tells us each time someone buys. We read the SKU on every line, find your product, and create the order in your dashboard. Lines that are not Printoutly products are ignored."] },
      { h: "Connect Etsy", steps: ["Open Stores in your dashboard, choose Connect store, then Etsy.", "Press Connect with Etsy, sign in there and approve.", "You land back on Stores with your shop connected. Orders placed from then on come in, and tracking goes back to Etsy when we ship."] },
      { h: "Connect Shopify or WooCommerce", steps: ["Open Stores in your dashboard and choose Connect store.", "Pick the platform and give the store a name.", "Shopify shows you its own signing secret, so paste that in. For WooCommerce, leave it empty and we create one.", "Copy the webhook address and secret into your shop's settings as a webhook for new orders."] },
      { h: "Put products on Etsy", p: ["Under Products, press Publish to Etsy. We create a draft listing with pictures, colors, sizes and SKUs already filled in. Check it on Etsy, say who prints it under production partners, and publish it there when you are happy."] },
      { h: "Copy the SKUs", p: ["For Shopify, WooCommerce and listings you make yourself, open a product and choose SKUs. Each color and size has its own code. Paste each one onto the matching variant in your shop. This is the step people skip, and it is the one that makes orders arrive correctly."] },
      { h: "Check it works", p: ["Press Send test order on the store. A sample order should appear under Orders within seconds. Cancel it afterwards and the money goes back to your wallet."] },
    ],
  },
  {
    slug: "designs-that-print-well",
    topic: "Design",
    title: "Make designs that print well",
    summary: "File types, size, color and contrast, so the product looks like the screen.",
    minutes: 3,
    cover: { type: "poster", color: "#ffffff", design: "race", bg: "#f7b5bf" },
    sections: () => [
      { h: "Use a big, clean file", p: ["Upload PNG, JPG or WebP, up to 8 MB. PNG with a clear background is the safest choice, because a white box around your art will print as a white box.", "Small pictures saved from the web turn soft when enlarged. Aim for at least 3000 pixels on the long side for anything that fills a shirt."] },
      { h: "Think about the fabric color", p: ["Dark ink disappears on a dark shirt. Click through every color you plan to sell in the editor, and drop the ones where the design gets lost. Six strong options beat ten where two are unreadable."] },
      { h: "Keep details thick", p: ["Hairlines and tiny text are the first things to vanish on fabric. If you cannot read it on your phone at arm's length, make it bigger."] },
      { h: "Stay inside the dashed area", p: ["The dashed box in the editor is the part that gets printed. Leave a little air around the edge so the design looks placed rather than squeezed."] },
      { h: "Only print what you may use", p: ["Logos, characters, song lyrics and photos of famous people normally belong to someone. Use your own work, or artwork you have a license to sell."] },
    ],
  },
  {
    slug: "price-your-products",
    topic: "Money",
    title: "Price your products so you earn",
    summary: "What each order costs, what your shop takes, and what is left for you.",
    minutes: 3,
    cover: { type: "mug", color: "#ffffff", design: "tide", bg: "#f58a6c" },
    sections: (items) => {
      const i = byMockup(items, "tee");
      const cost = i.baseCents + i.shippingCents;
      return [
        { h: "Add up the real cost", p: [`Every order has two costs with us: the printed product and its shipping. A ${i.title.toLowerCase()} is ${money(i.baseCents)} to make and ${money(i.shippingCents)} to ship, so ${money(cost)} in all. Larger sizes can cost a little more.`] },
        { h: "Work out what you keep", p: [`Sell that at ${money(i.suggestedCents)} with shipping included and ${money(i.suggestedCents - cost)} is left. Your shop platform and card payments take their own fees out of that. They change, so check their current rates and take them off before you decide.`] },
        { h: "Several items cost less to ship", p: ["The first item in an order ships at its normal rate and each extra item adds $1.50. A two-for deal therefore leaves you more than two separate orders at the same price."] },
        { h: "Leave room for a sale", p: ["If your everyday price has no slack, a 15 percent discount means working for nothing. Price so that a sale still pays you."] },
        { h: "Charge for the idea", p: ["People can buy a plain shirt anywhere. They are paying for a design that feels made for them, so compare yourself with other independent shops rather than with the cheapest listing you can find."] },
      ];
    },
  },
  {
    slug: "how-orders-and-your-wallet-work",
    topic: "Money",
    title: "How orders and your wallet work",
    summary: "When money is reserved, when it is charged, and when you get it back.",
    minutes: 2,
    cover: { type: "hoodie", color: "#24252a", design: "star", bg: "#9fd0ba" },
    sections: () => [
      { h: "An order arrives", p: ["We work out the cost of printing and shipping and reserve it in your wallet. Reserved money has not been spent. It is only set aside so the order can go ahead."] },
      { h: "You send it to production", p: ["Look the order over and press Send to production. That is when the reserved amount is charged. If you would rather not check each one, turn on Auto-produce for the store."] },
      { h: "If the wallet is short", p: ["The order waits. Add funds and waiting orders are picked up on their own, oldest first."] },
      { h: "If something is wrong", p: ["You can cancel any order until it ships. Before production the reservation is released. During production the charge is refunded to your wallet. Once an order has shipped it cannot be cancelled."] },
      { h: "Following it", p: ["Each order keeps a history: received, reserved, sent to production, shipped with its tracking number, delivered."] },
    ],
  },
  {
    slug: "test-before-you-launch",
    topic: "Getting started",
    title: "Test everything before you launch",
    summary: "A short list to run through before the first real customer does.",
    minutes: 2,
    cover: { type: "cap", color: "#25335c", design: "loud", bg: "#dcd8f0" },
    sections: () => [
      { h: "Look at every color", p: ["Open each product in the editor and click through the colors you ticked. Untick any where the design is hard to read."] },
      { h: "Send a test order", p: ["In Stores, press Send test order. Check that it appears under Orders with the right product, color and size."] },
      { h: "Order a sample", p: ["Under Orders, choose New order and enter your own address. You pay the normal cost of the product and shipping."] },
      { h: "Read your listing on a phone", p: ["Most people will see it there first. Is the first photo clear? Is the size guide easy to find? Does the delivery time match the one shown in our catalog?"] },
      { h: "Keep a little in your wallet", p: ["Enough for a handful of orders means none of them wait for you to top up."] },
    ],
  },
];
