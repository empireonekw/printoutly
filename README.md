# Printoutly — print-on-demand platform

A full print-on-demand marketplace modeled on the Printify workflow: sellers pick blank products from a catalog, design them in an editor, publish to Etsy or a hosted pop-up store, and orders are charged to the seller's wallet and routed to print providers.

**Stack:** Next.js 15 (App Router, server actions) · TypeScript · Tailwind CSS · Prisma + SQLite · JWT cookie auth

## Run it

```bash
npm install
npm run setup     # creates the SQLite DB and seeds demo data
npm run dev       # http://localhost:3000
```

Reset demo data at any time with `npm run db:seed`.

### Demo accounts

| Role     | Email                     | Password      |
|----------|---------------------------|---------------|
| Admin    | admin@printoutly.com      | admin123      |
| Seller   | seller@printoutly.com     | seller123     |
| Customer | customer@printoutly.com   | customer123   |

## The three panels

**Seller panel** (`/app`): the Printify-style dashboard
- Dashboard: weekly overview, growth-plan goal, bulk publish, revenue and profit
- Catalog: category tabs, search, product detail with provider comparison
- Editor (`/editor/[id]`): upload artwork, add text, graphics library, drag/scale/rotate layers, print areas (front, back, sleeves), color and size variants, edit/preview, undo/redo
- My products: tabs, filters, publish/unpublish/duplicate/delete; details page with mockups, SEO fields and a profit-margin calculator
- Orders: status filters, send to production (charges wallet), cancel and refund, manual and sample orders, Etsy sync
- Stores: pop-up store, Etsy (OAuth), manual/API; store switcher in the sidebar
- Settings: store name/GPSR, ship-from, order approval (auto/manual), branding, gift messages
- Wallet (test-mode top-up), Insights, My library, Account, Premium upgrade

**Customer panel**
- Pop-up storefront `/shop/[slug]`: product pages, cart, checkout (test mode, no payment taken)
- `/account`: order history, tracking timeline, profile

**Admin panel** (`/admin`)
- Overview KPIs and charts, users (roles, plans, suspend, wallet adjustments), catalog CRUD with per-provider pricing, categories, print providers, all orders (status, tracking, charge, refund), seller-product moderation, stores, transactions, integrations, platform settings

## Integrations

Add keys to `.env` and restart `npm run dev`.

### Etsy (Open API v3)
1. Create an app at https://www.etsy.com/developers and copy the keystring and shared secret.
2. Set `ETSY_API_KEY`, `ETSY_SHARED_SECRET`, `ETSY_REDIRECT_URI` (default `http://localhost:3000/api/integrations/etsy/callback`) and register that redirect URI on the Etsy app.
3. Seller → Stores → **Connect Etsy**. Publishing then creates Etsy draft listings, and **Sync Etsy orders** imports paid receipts.

Code: `src/lib/etsy.ts`, `src/app/api/integrations/etsy/*`

### Printify API
1. Printify → Account → Connections → generate a personal access token.
2. Set `PRINTIFY_API_TOKEN`.
3. Admin → Integrations: lists your Printify shops and can import catalog blueprints, providers and variants into Printoutly.

Code: `src/lib/printify.ts` (includes `submitOrder` for forwarding orders to Printify for fulfillment), `src/app/api/integrations/printify/import`

## Not production-ready yet
- Payments: checkout and wallet top-ups are test mode. Add Stripe (or similar) before going live.
- Google/Apple sign-in buttons are placeholders until OAuth credentials are added.
- Uploads are saved to `public/uploads`. Use S3 or similar storage in production.
- SQLite is fine for development. Switch the Prisma datasource to Postgres for production.
- Product photos are hotlinked from Unsplash. Replace them with your own photography or licensed mockups.

## Connecting seller stores (no keys for sellers)
Sellers click **Connect** on *My stores*, log in on Etsy / Shopify / WordPress and click **Allow**. No API keys on their side.
The owner sets each platform up **once** in **Admin → Integrations** (Etsy keystring + shared secret, Shopify client ID + secret, Printify token). Until a platform is set up, sellers see "Coming soon".
WooCommerce needs no owner keys but only completes once the site is deployed on https.
