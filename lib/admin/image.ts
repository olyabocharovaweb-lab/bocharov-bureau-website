import "server-only";
import sharp from "sharp";

export const MAX_UPLOAD = 4 * 1024 * 1024;
const FORMATS = new Set(["jpeg", "png", "webp", "heif"]); // heif = AVIF in sharp

/**
 * Decodes the upload and re-encodes it as WebP, at most 2560 px wide. The file type comes from the bytes, not from
 * the name or the browser; SVG and anything undecodable is refused; EXIF (camera, location) is dropped.
 */
export async function processImage(input: Buffer) {
  try {
    const image = sharp(input, { limitInputPixels: 50_000_000, failOn: "error" });
    const { format } = await image.metadata();
    if (!format || !FORMATS.has(format)) return null;
    const { data, info } = await image
      .rotate()
      .resize({ width: 2560, height: 5000, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch {
    return null;
  }
}
