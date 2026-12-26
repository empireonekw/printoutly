import CatalogItem from "../models/CatalogItem.js";
import { plain } from "./api.js";
import { CATALOG } from "./catalogData.js";
import { connectDb, isDbOffline } from "./db.js";

const WAIT_MS = 2500;
const FRESH_MS = 60_000;
const memo = (globalThis.__printoutlyCatalog ??= { items: null, at: 0 });

/** After a price change: the next visitor gets fresh prices. */
export const refreshPublicCatalog = () => { memo.at = 0; };

async function load() {
  await connectDb();
  memo.items = plain(await CatalogItem.find().sort({ sort: 1 }).lean());
  memo.at = Date.now();
  return memo.items;
}

/** Catalog for the homepage: from MongoDB when it answers quickly, else the last copy, else the built-in one. */
export async function getPublicCatalog() {
  if (memo.items && Date.now() - memo.at < FRESH_MS) return memo.items;
  let timer;
  const fallback = () => memo.items ?? CATALOG;
  const fromDb = load().catch((err) => {
    if (!isDbOffline(err)) throw err;
    console.warn(`[catalog] ${err.message} Showing a saved copy.`);
    return fallback();
  });
  const late = new Promise((resolve) => { timer = setTimeout(() => resolve(fallback()), WAIT_MS); });
  try {
    return await Promise.race([fromDb, late]);
  } finally {
    clearTimeout(timer);
    fromDb.catch(() => {});
  }
}
