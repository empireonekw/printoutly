import fs from "node:fs/promises";
import path from "node:path";
import { ApiError, route } from "@/lib/api";
import { MIME, UPLOAD_DIR } from "@/lib/cloudinary";

export const GET = route(async (_req, { name }) => {
  // Strict pattern doubles as path traversal protection.
  const ext = /^[a-f0-9]{32}\.(png|jpg|webp)$/.exec(name)?.[1];
  const buf = ext && (await fs.readFile(path.join(UPLOAD_DIR, name)).catch(() => null));
  if (!buf) throw new ApiError(404, "Image not found.");
  return new Response(buf, {
    headers: { "content-type": MIME[ext], "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" },
  });
});
