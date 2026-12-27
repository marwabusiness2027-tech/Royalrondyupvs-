import "server-only";
import sharp from "sharp";
import { one } from "./db";

export class ImageError extends Error {}
/** Decodes and re-encodes every upload, which drops hidden data such as GPS location. */
export async function saveImage(file: File, isPublic: boolean): Promise<string> {
  if (file.size > 8 * 1024 * 1024) throw new ImageError("size");
  let out;
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000 });
    const { format } = await img.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) throw new Error("type");
    out = await img.rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  } catch { throw new ImageError("type"); }
  const r = await one("insert into media(mime,bytes,width,height,is_public) values('image/webp',$1,$2,$3,$4) returning id", [out.data, out.info.width, out.info.height, isPublic]);
  return r!.id;
}
export const fileOf = (f: FormData, name: string) => { const v = f.get(name); return v instanceof File && v.size ? v : null; };
