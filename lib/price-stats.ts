import { getAllPerfumeSummaries } from "@/lib/catalog";
import type { BrandTier, ProductSummary } from "@/lib/catalog-types";

export interface PriceRow {
  label: string;
  href?: string;
  count: number;
  low: number;
  median: number;
  high: number;
}

export interface PriceStats {
  listings: number;
  sizes: PriceRow[];
  tiers: PriceRow[];
  strengths: PriceRow[];
  houses: PriceRow[];
}

const MIN_SAMPLE = 20;
const PARTIAL_BOTTLE = /\b(decant|vial|sample|tester|refill|miniature|mini|gift set|coffret)\b/i;

const quantile = (sorted: number[], q: number) => {
  const at = (sorted.length - 1) * q;
  const lo = Math.floor(at);
  return sorted[lo] + (sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]) * (at - lo);
};

function row(label: string, prices: number[], href?: string): PriceRow | null {
  if (prices.length < MIN_SAMPLE) return null;
  const sorted = [...prices].sort((a, b) => a - b);
  const [low, median, high] = [0.25, 0.5, 0.75].map((q) => Math.round(quantile(sorted, q) / 10) * 10);
  return { label, href, count: prices.length, low, median, high };
}

/** ml of a full, single bottle; null for sets, samples and sizes that are not stated. */
function bottlesOf(p: ProductSummary): { ml: number; price: number }[] {
  if (!p.isPerfume || p.isFlagship || p.isGiftSet || p.isMiniature || PARTIAL_BOTTLE.test(p.title)) return [];
  return p.variants.flatMap((v) => {
    const text = /ml/i.test(v.title) ? v.title : p.primarySize;
    if (PARTIAL_BOTTLE.test(text) || /[x×+]\s*\d|\d\s*[x×]/i.test(text)) return [];
    const ml = Number(text.match(/(\d+(?:\.\d+)?)\s*ml/i)?.[1]);
    return ml && v.price > 0 ? [{ ml, price: v.price }] : [];
  });
}

const TIERS: { tier: BrandTier; label: string; href: string }[] = [
  { tier: "middle-eastern", label: "Middle Eastern", href: "/collections/middle-eastern-perfumes" },
  { tier: "designer", label: "Designer", href: "/collections/designer-perfumes" },
  { tier: "niche", label: "Niche", href: "/collections/niche-perfumes" },
];

let cached: PriceStats | null = null;

/** Medians and middle halves of the listed prices in this shop's own catalogue. House scents are left out. */
export function getPriceStats(): PriceStats {
  if (cached) return cached;
  const bottles = getAllPerfumeSummaries().flatMap((p) => bottlesOf(p).map((b) => ({ ...b, p })));
  const full = bottles.filter((b) => b.ml === 100);
  const prices = (list: typeof bottles) => list.map((b) => b.price);
  const keep = (rows: (PriceRow | null)[]) => rows.filter((r): r is PriceRow => r !== null);

  const houses = new Map<string, typeof bottles>();
  for (const b of full) houses.set(b.p.brandSlug, [...(houses.get(b.p.brandSlug) ?? []), b]);
  const strengths = [...new Set(full.map((b) => b.p.concentration))];

  cached = {
    listings: bottles.length,
    sizes: keep([30, 50, 75, 100, 200].map((ml) => row(`${ml} ml`, prices(bottles.filter((b) => b.ml === ml))))),
    tiers: keep(TIERS.map((t) => row(t.label, prices(full.filter((b) => b.p.brandTier === t.tier)), t.href))),
    strengths: keep(strengths.map((c) => row(c, prices(full.filter((b) => b.p.concentration === c))))).sort((a, b) => b.count - a.count),
    houses: keep([...houses.entries()].map(([slug, list]) => row(list[0].p.brand, prices(list), `/brands/${slug}`)))
      .sort((a, b) => b.count - a.count)
      .slice(0, 40)
      .sort((a, b) => a.median - b.median),
  };
  return cached;
}
