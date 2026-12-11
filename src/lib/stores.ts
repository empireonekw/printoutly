import { db } from "./db";
import { slugify } from "./utils";

/** Create or refresh a connected sales-channel store for a seller (no duplicates per shop). */
export async function upsertChannelStore(userId: string, channel: string, externalId: string, name: string, tokens: { accessToken?: string; refreshToken?: string }) {
  const existing = await db.store.findFirst({ where: { userId, channel, externalId } });
  const data = { connected: true, name, accessToken: tokens.accessToken ?? null, refreshToken: tokens.refreshToken ?? null };
  if (existing) return db.store.update({ where: { id: existing.id }, data });
  let slug = slugify(`${channel}-${name}`) || channel.toLowerCase();
  if (await db.store.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
  return db.store.create({ data: { ...data, userId, channel, externalId, slug } });
}
