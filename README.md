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

## Put it online

The live site runs on our server with PM2, nginx and the server's own MongoDB, behind Cloudflare.

Commit your changes, then run this on your computer:

```
npm run deploy
```

It sends your commits to GitHub, sends the settings in `.env.local` to the server over SSH, and updates the live site.
If a new version does not come up, the previous one is put back. It needs a file named `.deploy-host` in this folder
with the server login, for example `root@203.0.113.5`. Git ignores that file and `.env.local`.

Everything also works from a terminal on the server alone. The first run makes the settings file with random secrets:

```
git clone https://github.com/empireonekw/printoutly.git /www/wwwroot/printoutly-app
bash /www/wwwroot/printoutly-app/scripts/deploy.sh
```

Later updates need only the second line. To change settings such as the Etsy keys, edit
`/www/wwwroot/printoutly-app/.env.local` on the server, then run `pm2 restart printoutly-app`.

- Never commit `.env.local`: this repository is public.
- The server keeps its own database, web address, secrets and first password. Changing `ENCRYPTION_KEY` would make saved Etsy logins unreadable.
- Artwork and wallet balances are in the `data` folder on the server. Updates leave it alone, but it needs its own backup.
- The first run makes a new database on the server and adds the catalog and the first accounts (`npm run seed`). Atlas is not used. Use the PM2 app as one process only: balances are kept in its memory.

## Admin panel

Log in with an admin account and you land on `/admin`: users, orders, products, stores, catalog prices, wallets and a log of every admin change.
The first admin is `admin@printoutly.test` with `DEMO_PASSWORD` from `.env.local`. On the server, `node scripts/server/env.mjs get DEMO_PASSWORD` shows it.
To make your own admin login, run `npm run admin` and type an email and password. It also resets a forgotten admin password.
Never put them in the code: this repository is public. You can also open any user and press **Make admin**. The rules live in `lib/admin.js` (pages) and `requireUser("admin")` (API).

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
