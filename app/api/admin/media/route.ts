import { randomUUID } from "node:crypto";
import { put } from "@vercel/blob";
import { getDb, schema } from "@/lib/db";
import { audit } from "@/lib/admin/audit";
import { getAdmin } from "@/lib/admin/auth";
import { MAX_UPLOAD, processImage } from "@/lib/admin/image";
import { isSameOrigin, withinLimit } from "@/lib/rate-limit";

const error = (message: string, status: number) => Response.json({ error: message }, { status });

/** POST /api/admin/media — the raw image bytes → { id, url, width, height }. Admins only. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return error("Forbidden", 403);
  const admin = await getAdmin();
  if (!admin) return error("Sign in again.", 401);
  if (!(await withinLimit("upload", admin.id, 60, 60 * 60))) return error("Too many uploads, try again later.", 429);
  if (Number(request.headers.get("content-length")) > MAX_UPLOAD) return error("The image is larger than 4 MB.", 413);

  const input = Buffer.from(await request.arrayBuffer());
  if (input.length > MAX_UPLOAD) return error("The image is larger than 4 MB.", 413);
  const image = await processImage(input);
  if (!image) return error("This file is not a JPEG, PNG, WebP or AVIF image.", 415);

  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    return error("Image storage isn't connected (BLOB_READ_WRITE_TOKEN).", 503);
  }
  const { data, width, height } = image;
  const { url } = await put(`blog/${randomUUID()}.webp`, data, { access: "public", contentType: "image/webp" });
  const [row] = await getDb().insert(schema.media).values({ url, width, height, size: data.length }).returning({ id: schema.media.id });
  await audit(admin, "media.upload", url);
  return Response.json({ id: row.id, url, width, height });
}
