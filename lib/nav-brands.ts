import type { BrandSummary, BrandTier } from "@/lib/catalog-types";

export interface NavBrandItem {
  name: string;
  slug: string;
  tier: BrandTier;
  count: number;
}

export const FEATURED_ME_BRANDS = [
  "lattafa",
  "rasasi",
  "afnan",
  "armaf",
  "french-avenue",
  "paris-corner",
  "ahmed-al-maghribi",
  "ajmal",
  "al-haramain",
  "swiss-arabian",
  "khadlaj",
  "fragrance-world",
  "maison-alhambra",
  "riiffs",
  "arabiyat-prestige",
  "zimaya",
  "rayhaan",
  "naseem",
  "hamidi",
  "ibraheem-al-qurashi",
  "taif-al-emarat",
  "nusuk",
  "ard-al-zaafaran",
  "reef",
];

export const FEATURED_POPULAR_SLUGS = [
  "christian-dior",
  "versace",
  "giorgio-armani",
  "tom-ford",
  "yves-saint-laurent",
  "bvlgari",
  "jean-paul-gaultier",
  "paco-rabanne",
  "carolina-herrera",
  "hugo-boss",
  "calvin-klein",
  "gucci",
  "dolce-and-gabbana",
  "hermes",
  "prada",
  "burberry",
  "azzaro",
  "givenchy",
  "lattafa",
  "rasasi",
  "afnan",
  "armaf",
  "ahmed-al-maghribi",
  "ajmal",
  "paris-corner",
  "fragrance-world",
  "maison-alhambra",
  "creed",
  "parfums-de-marly",
  "xerjoff",
  "maison-francis-kurkdjian",
  "initio",
  "amouage",
  "kilian",
  "mancera",
  "montale",
  "nishane",
  "eze-perfume",
];

export const FEATURED_NICHE_SLUGS = ["creed", "parfums-de-marly", "xerjoff", "memo-paris", "mancera", "initio", "nishane", "christian-dior", "tom-ford", "guerlain"];

const DIRECTORY_SIZE = 60;

/** Only the brands the menus show. The full list lives on /brands, not in every page's payload. */
export function getNavBrands(brands: BrandSummary[]): NavBrandItem[] {
  const featured = new Set([...FEATURED_ME_BRANDS, ...FEATURED_POPULAR_SLUGS, ...FEATURED_NICHE_SLUGS]);
  const directory = [...brands]
    .filter((b) => !b.slug.includes("octopus"))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, DIRECTORY_SIZE);
  const inDirectory = new Set(directory.map((b) => b.slug));
  return brands
    .filter((b) => featured.has(b.slug) || inDirectory.has(b.slug))
    .map(({ name, slug, tier, count }) => ({ name, slug, tier, count }));
}

export function directoryBrands(items: NavBrandItem[]): NavBrandItem[] {
  return items
    .filter((b) => !b.slug.includes("octopus"))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, DIRECTORY_SIZE);
}
