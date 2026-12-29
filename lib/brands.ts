import fs from "fs";
import path from "path";
import { normalizeVendorName, slugifyBrandName } from "./catalog-types";

export interface BrandInfo {
  name: string;
  slug: string;
  count: number;
  sampleImage: string;
  minPrice: number;
  maxPrice: number;
}

// One normaliser for pages and sitemaps: two copies had drifted apart and listed a 404 brand URL
export const slugifyBrand = slugifyBrandName;

let cachedBrands: BrandInfo[] | null = null;

export function getAllBrands(): BrandInfo[] {
  if (cachedBrands) return cachedBrands;

  const rawPath = path.join(process.cwd(), "lib", "data", "products.json");
  const raw = JSON.parse(fs.readFileSync(rawPath, "utf8")) as Array<{
    vendor?: string;
    product_type?: string;
    title?: string;
    variants?: Array<{ price?: string | number }>;
    images?: Array<{ src?: string; local_src?: string; localPath?: string }>;
  }>;

  const map = new Map<string, BrandInfo>();

  for (const p of raw) {
    const pType = (p.product_type || "").trim();
    if (!/^(Perfume|Perfume & Cologne|perf)$/i.test(pType)) continue;
    if (/\bgift card\b|\bblotter\b|\bstrips\b/i.test(p.title || "")) continue;

    const brand = normalizeVendorName(p.vendor);
    if (brand === "Perfume Network India" || brand === "Buy 1 Get 1 Free") continue;

    const slug = slugifyBrand(brand);
    const price = Number(p.variants?.[0]?.price || 0);
    const img =
      p.images?.[0]?.local_src ||
      p.images?.[0]?.localPath ||
      p.images?.[0]?.src ||
      "/placeholder.svg";

    const existing = map.get(slug);
    if (!existing) {
      map.set(slug, {
        name: brand,
        slug,
        count: 1,
        sampleImage: img,
        minPrice: price,
        maxPrice: price,
      });
    } else {
      existing.count += 1;
      if (price > 0 && (existing.minPrice === 0 || price < existing.minPrice)) {
        existing.minPrice = price;
      }
      if (price > existing.maxPrice) existing.maxPrice = price;
      if (existing.sampleImage === "/placeholder.svg" && img !== "/placeholder.svg") {
        existing.sampleImage = img;
      }
    }
  }

  cachedBrands = Array.from(map.values()).sort((a, b) => b.count - a.count);
  return cachedBrands;
}

export function getBrandBySlug(slug: string): BrandInfo | null {
  const clean = slug.toLowerCase().trim();
  const normalized =
    clean === "bvlagri"
      ? "bvlgari"
      : clean === "eze"
        ? "eze-perfume"
        : clean;
  return getAllBrands().find((b) => b.slug === normalized) || null;
}
