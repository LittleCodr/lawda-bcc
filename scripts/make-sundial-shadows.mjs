// Turns the nine sundial cut-outs into the shadows they cast: public/images/sundial/shadow/*.webp
// Run `node scripts/make-sundial-shadows.mjs` after changing a bottle photo.
import fs from "node:fs";
import sharp from "sharp";

const dir = new URL("../public/images/sundial/", import.meta.url).pathname;
/** Share of light that bright, clear parts let through. Bottles not listed are coated or lacquered, so they block it all. */
const GLASS = {
  "creed-aventus-eau-de-parfum-1": 0.7,
  "lattafa-khamrah-waha-eau-de-parfum-for-men": 0.7,
  "armani-acqua-di-gio-profondo-parfum-for-men": 0.55,
  "versace-eros-parfum-for-men": 0.5,
};
/** Paper labels block light however pale they are: left, top, right, bottom as shares of the photo */
const LABEL = { "creed-aventus-eau-de-parfum-1": [0.17, 0.68, 0.83, 0.89] };
/** Room for the soft edge, as a share of the bottle's height. The CSS height of .dial-shadow matches it. */
const PAD = 0.08;
/** The sun is a disc, so an edge blurs in proportion to its height above the ground */
const SOFT = 0.03;
const STEPS = 7;

fs.mkdirSync(`${dir}shadow`, { recursive: true });
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".webp"))) {
  const { data, info } = await sharp(dir + file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pad = Math.round(info.height * PAD);
  const [w, h] = [info.width + 2 * pad, info.height + pad];
  const name = file.replace(".webp", "");
  const glass = GLASS[name] ?? 0;
  const [left, top, right, bottom] = LABEL[name] ?? [1, 1, 0, 0];
  // Glass this thick scatters light, so print on it must not stay readable in the shadow
  const soft = await sharp(dir + file).removeAlpha().greyscale().blur(info.height * 0.022).raw().toBuffer();
  // Taller than the picture by one pad, so blurring does not thin the shadow where it meets the bottle
  const block = Buffer.alloc(w * (h + pad));
  for (let y = 0; y < info.height + pad; y++) {
    const row = Math.min(y, info.height - 1);
    const alpha = (x) => data[(row * info.width + x) * 4 + 3];
    let [from, to] = [0, info.width - 1];
    while (from < to && alpha(from) < 128) from++;
    while (to > from && alpha(to) < 128) to--;
    for (let x = 0; x < info.width; x++) {
      const label = x > left * info.width && x < right * info.width && row > top * info.height && row < bottom * info.height;
      const light = label ? 0 : soft[row * info.width + x] / 255;
      // Gaps inside the outline come from cutting out the photo, not from the bottle
      block[(y + pad) * w + x + pad] = (x > from && x < to ? 255 : alpha(x)) * (1 - glass * light);
    }
  }
  const blurred = await Promise.all(
    Array.from({ length: STEPS }, (_, s) =>
      sharp(block, { raw: { width: w, height: h + pad, channels: 1 } })
        .blur(Math.max(0.5, (s / (STEPS - 1)) * SOFT * info.height))
        .toColourspace("b-w")
        .raw()
        .toBuffer()
    )
  );
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const at = Math.min(1, (h - 1 - y) / info.height) * (STEPS - 1);
    const low = Math.min(STEPS - 2, Math.floor(at));
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      out[i * 4 + 3] = blurred[low][i] + (blurred[low + 1][i] - blurred[low][i]) * (at - low);
    }
  }
  const { size } = await sharp(out, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 60, alphaQuality: 80 }).toFile(`${dir}shadow/${file}`);
  console.log(file, `${w}x${h}`, `${(size / 1024).toFixed(1)} KB`);
}
