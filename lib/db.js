import dns from "node:dns";
import mongoose from "mongoose";

const cache = (globalThis.__printoutlyDb ??= { conn: null, promise: null });

/**
 * Thrown instead of the driver's own error, which carries class instances
 * that Next.js cannot pass to error boundaries.
 */
export class DbUnavailableError extends Error {
  constructor(reason) {
    super(`Could not reach MongoDB (${reason}). Check the internet connection, and that this IP is allowed in Atlas.`);
    this.name = "DbUnavailableError";
    this.code = "db_unavailable";
  }
}

const NETWORK = /^Mongo(ose)?(ServerSelection|Network|NetworkTimeout|NotConnected|PoolCleared|PoolClosed)Error$/;
const DNS_CODES = ["EREFUSED", "ECONNREFUSED", "ESERVFAIL", "ETIMEOUT", "ENOTFOUND", "ENODATA", "EAI_AGAIN"];
export const isDbOffline = (err) =>
  err?.code === "db_unavailable" || NETWORK.test(err?.name ?? "") || (err?.syscall === "querySrv" && DNS_CODES.includes(err.code));

// mongodb+srv:// needs an SRV lookup, which some home routers refuse at random.
// Public resolvers are added behind the system ones, so they are only a fallback.
function addDnsFallback() {
  const current = dns.getServers();
  const extra = ["1.1.1.1", "8.8.8.8"].filter((s) => !current.includes(s));
  if (extra.length) dns.setServers([...current, ...extra]);
}

async function open(uri) {
  if (uri.startsWith("mongodb+srv://")) addDnsFallback();
  for (let attempt = 1; ; attempt++) {
    try {
      return await mongoose.connect(uri, { serverSelectionTimeoutMS: 6000, maxPoolSize: 10 });
    } catch (err) {
      if (!isDbOffline(err)) throw err;
      await mongoose.disconnect().catch(() => {});
      if (attempt === 2) throw new DbUnavailableError(err.code || err.name);
      console.warn(`[db] connection attempt failed (${err.code || err.name}), retrying`);
    }
  }
}

export async function connectDb() {
  if (cache.conn) {
    if (mongoose.connection.readyState === 1) return cache.conn;
    // The network dropped after we connected. The driver reconnects by itself, so give it a moment.
    try {
      await mongoose.connection.db.admin().ping();
      return cache.conn;
    } catch (err) {
      if (!isDbOffline(err)) throw err;
      throw new DbUnavailableError(err.code || err.name);
    }
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Copy .env.example to .env.local.");
  cache.promise ??= open(uri);
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
  return cache.conn;
}
