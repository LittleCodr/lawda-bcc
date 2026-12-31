const SHOPIFY = "https://cdn.shopify.com/";
// Folders with small copies made by scripts/make-photo-sizes.mjs
const LOCAL =
  /^(\/harsh-beniwal\/octopus\/perfumes\/images|\/images\/(?:new-releases|french-avenue-eau-de-brun|rasasi-hawas-discovery-set))\/([^/.]+)\.(?:png|jpe?g|webp)$/;

/** A srcset for photos that exist in several sizes, so a phone never downloads the full original. */
export function photoSrcSet(src: string, widths: number[]): string | undefined {
  if (src.startsWith(SHOPIFY)) {
    const base = src.replace(/([?&])width=\d+&?/, "$1").replace(/[?&]$/, "");
    const join = base.includes("?") ? "&" : "?";
    return widths.map((w) => `${base}${join}width=${w} ${w}w`).join(", ");
  }
  const local = LOCAL.exec(src);
  return local ? [480, 1200].map((w) => `${local[1]}/sm/${local[2]}-${w}.webp ${w}w`).join(", ") : undefined;
}
