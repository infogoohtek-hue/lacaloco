import { readdir } from "node:fs/promises";
import path from "node:path";

export async function venueImages() {
  const root = path.join(process.cwd(), "public", "images");
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && /\.(?:avif|jpe?g|png|webp)$/i.test(entry.name))
    .map((entry) => "/images/" + path.relative(root, path.join(entry.parentPath, entry.name))
      .split(path.sep).map(encodeURIComponent).join("/"))
    .sort();
}
