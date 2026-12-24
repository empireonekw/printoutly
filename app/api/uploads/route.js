import { ApiError, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { sniffImage, storeImage } from "@/lib/cloudinary";
import { rateLimit } from "@/lib/rateLimit";

const MAX = 8 * 1024 * 1024;

export const POST = route(async (req) => {
  const user = await requireUser();
  rateLimit(`upload:${user._id}`, 60, 60 * 60_000);
  if (Number(req.headers.get("content-length")) > MAX + 10_000) throw new ApiError(413, "Images can be up to 8 MB.");
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!file || typeof file === "string") throw new ApiError(400, "Choose an image to upload.");
  if (file.size > MAX) throw new ApiError(413, "Images can be up to 8 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniffImage(buf);
  if (!ext) throw new ApiError(415, "Use a PNG, JPG or WebP image.");
  return { src: await storeImage(buf, ext) };
});
