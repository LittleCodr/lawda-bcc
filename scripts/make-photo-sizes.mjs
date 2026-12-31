// Makes the small WebP copies that lib/photo-sizes.ts points at.
// Run after adding a photo to one of these folders: node scripts/make-photo-sizes.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const FOLDERS = [
  "public/harsh-beniwal/octopus/perfumes/images",
  "public/images/new-releases",
  "public/images/french-avenue-eau-de-brun",
  "public/images/rasasi-hawas-discovery-set",
];
const WIDTHS = [480, 1200];

for (const folder of FOLDERS) {
  const out = path.join(folder, "sm");
  fs.mkdirSync(out, { recursive: true });
  const photos = fs.readdirSync(folder).filter((f) => /\.(png|jpe?g|webp)$/.test(f));
  for (const photo of photos) {
    for (const width of WIDTHS) {
      const file = path.join(out, `${photo.replace(/\.\w+$/, "")}-${width}.webp`);
      if (fs.existsSync(file)) continue;
      await sharp(path.join(folder, photo)).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(file);
    }
  }
}
