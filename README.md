# Printoutly

Print on demand for independent shops: design products, receive shop orders by webhook, pay for production from a wallet.
Next.js App Router, plain JavaScript, Tailwind CSS, Mongoose.

## Run it

```
npm install
cp .env.example .env.local   # fill in MONGODB_URI, SESSION_SECRET, ENCRYPTION_KEY, DEMO_PASSWORD
npm run seed                 # catalog plus merchant@printoutly.test and admin@printoutly.test
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests: gateway, signatures, sessions, webhook adapters |
| `npm run smoke` | End-to-end API check against the running local app. Empties the demo merchant's mock wallet first |
| `npm run build && npm start` | Production build |

## How billing works

1. **Authorize**: an order arrives and its cost moves from available to reserved. If the wallet is short, the order waits and is funded by the next top-up.
2. **Capture**: the order goes to production and the reserved amount is charged.

Cancelling releases a reservation or refunds a charge. Every money call carries an idempotency key.

`lib/payments/mockMemoryGateway.js` holds balances in memory and saves them to `data/mock-payments.json`.
To move to Stripe, write a gateway with the same methods and return it from `lib/payments/index.js`.
The mock needs one long-running server with a writable disk, so replace it before deploying to serverless hosting.

## Webhooks

`POST /api/webhooks/{shopify|woocommerce|etsy}?store={storeId}`, signed with a base64 HMAC-SHA256 of the raw body.
Orders are unique per store and external order id. Lines are matched to products by SKU.

## Etsy

Merchants press **Connect with Etsy** on the Stores page and approve on Etsy (OAuth 2 with PKCE).

1. In your Etsy app, register `APP_URL/api/etsy/callback` as a callback URL. It must match exactly, and Etsy asks for https.
2. Set `ETSY_API_KEY` (keystring) and `ETSY_SHARED_SECRET`, then restart.
3. For instant orders, add `APP_URL/api/etsy/webhook` in Etsy's webhook portal for `order.paid` and `order.canceled`, and set `ETSY_WEBHOOK_SECRET`.

Without step 3, orders are fetched when a merchant opens Orders or Stores (at most every 5 minutes) or presses Check for orders.
Only orders placed after connecting are imported. Tokens are stored encrypted. Shipping an order sends its tracking number to Etsy.

**Publish to Etsy** (Products page) creates a draft listing with one picture per color and a SKU per variant. Pictures are drawn in the browser from the product drawing.
Shops connected before this existed must approve once more, because it needs extra permissions.

## Not connected yet

- `lib/mailer.js` logs emails instead of sending them.
- Artwork is stored in `data/uploads` unless the Cloudinary variables are set.
- Products are pushed to Etsy only, as drafts, and later edits are not sent. For other shops merchants copy the SKUs.
