import fs from "fs";
import path from "path";
import { getAllBrands, type BrandInfo } from "@/lib/brands";
import {
  getAllCollectionSlugs,
  getAllProducts,
  type EnrichedProduct,
} from "@/lib/catalog";
import {
  CANONICAL_ORIGIN,
  COLLECTION_CONSOLIDATION_REDIRECTS,
  isIndexableBrand,
  isIndexableProduct,
  isLegacyNonIndexableCollection,
  selectStaticBuiltProducts,
} from "@/lib/seo";

export const SITE_URL = CANONICAL_ORIGIN;

export function toAbsoluteSiteUrl(src: string): string {
  if (!src) return `${SITE_URL}/logo.png`;
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  return `${SITE_URL}${src.startsWith("/") ? src : `/${src}`}`;
}

export function escapeXml(unsafe: string): string {
  return String(unsafe || "").replace(/[<>&'"]/g, (char) => {
    switch (char) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      case '"':
        return "&quot;";
      default:
        return char;
    }
  });
}

const FALLBACK_STATIC_DATE = new Date("2026-12-01T00:00:00Z");

export function toSafeDate(raw?: string): Date {
  if (!raw) return FALLBACK_STATIC_DATE;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? FALLBACK_STATIC_DATE : parsed;
}

/**
 * Returns valid, indexable perfume collection slugs (excluding consolidated brand duplicates and non-perfume junk).
 */
export function getValidCollectionSlugs(): string[] {
  const staticHandles = getAllCollectionSlugs();
  const brandSlugs = new Set(getAllBrands().map((b) => b.slug));

  return Array.from(new Set(staticHandles)).filter(
    (slug) =>
      !COLLECTION_CONSOLIDATION_REDIRECTS[slug] &&
      !brandSlugs.has(slug) &&
      !isLegacyNonIndexableCollection(slug)
  );
}

/**
 * Returns only quality-gated indexable perfume brand pages (>= 2 stocked products, excluding consolidated hubs).
 */
export function getVerifiedBrandEntries(): BrandInfo[] {
  return getAllBrands().filter((b) => isIndexableBrand(b));
}

export function getVerifiedCatalogProducts(includeNonPerfumes = false): EnrichedProduct[] {
  const seenHandles = new Set<string>();
  const unique: EnrichedProduct[] = [];

  for (const product of getAllProducts(includeNonPerfumes)) {
    if (!product.handle || seenHandles.has(product.handle)) continue;
    if (!includeNonPerfumes && !isIndexableProduct(product)) continue;
    seenHandles.add(product.handle);
    unique.push(product);
  }

  return selectStaticBuiltProducts(unique);
}

export function getHarshBeniwalPerfumeHandles(): string[] {
  try {
    const hbPath = path.join(
      process.cwd(),
      "harsh-beniwal",
      "octopus",
      "perfumes",
      "scraped_products.json"
    );
    if (!fs.existsSync(hbPath)) return [];
    const parsed = JSON.parse(fs.readFileSync(hbPath, "utf-8")) as Array<{
      handle?: string;
    }>;
    return parsed.map((p) => (p.handle || "").trim()).filter(Boolean);
  } catch (err) {
    console.error("Error reading Octopus Perfume handles for sitemap:", err);
    return [];
  }
}

