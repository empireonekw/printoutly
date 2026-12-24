import crypto from "node:crypto";

export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function hmac(secret, data, encoding = "base64") {
  return crypto.createHmac("sha256", secret).update(data).digest(encoding);
}

// Signed token: base64url(json).signature
export function signToken(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${hmac(secret, body, "base64url")}`;
}

export function verifyToken(token, secret) {
  if (typeof token !== "string") return null;
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return null;
  if (!safeEqual(sig, hmac(secret, body, "base64url"))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

function encryptionKey() {
  const key = Buffer.from(process.env.ENCRYPTION_KEY || "", "base64url");
  if (key.length !== 32) throw new Error("ENCRYPTION_KEY must be 32 bytes, base64url encoded.");
  return key;
}

export function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const data = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

export function decrypt(value) {
  const [iv, tag, data] = value.split(".").map((p) => Buffer.from(p, "base64url"));
  const d = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString("utf8");
}

export const randomId = (bytes = 12) => crypto.randomBytes(bytes).toString("hex");
