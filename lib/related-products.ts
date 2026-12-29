import type { EnrichedProduct } from "./catalog-types";

/** `limit` items following `index` in `list`, wrapping round, excluding the item itself. */
function ringAfter<T>(list: T[], index: number, limit: number): T[] {
  const out: T[] = [];
  for (let i = 1; i < list.length && out.length < limit; i++) out.push(list[(index + i) % list.length]);
  return out;
}

let brandIndex: { source: EnrichedProduct[]; groups: Map<string, EnrichedProduct[]> } | null = null;

/**
 * Same-brand links as a ring rather than "the first N of the brand", so every product is linked
 * from several others and crawlers can reach the whole catalogue.
 */
export function getBrandNeighbours(all: EnrichedProduct[], product: EnrichedProduct, limit: number): EnrichedProduct[] {
  if (brandIndex?.source !== all) {
    const groups = new Map<string, EnrichedProduct[]>();
    for (const p of all) {
      if (!p.available || p.price <= 0) continue;
      const group = groups.get(p.brandSlug);
      if (group) group.push(p);
      else groups.set(p.brandSlug, [p]);
    }
    brandIndex = { source: all, groups };
  }
  const group = brandIndex.groups.get(product.brandSlug) || [];
  const index = group.findIndex((p) => p.handle === product.handle);
  return index === -1 ? group.slice(0, limit) : ringAfter(group, index, limit);
}

/** Similar products from other brands: same gender, concentration and lead scent family, nearest in price. */
export function createSimilarFinder(all: EnrichedProduct[]) {
  const keyOf = (p: EnrichedProduct) => `${p.gender}|${p.concentration}|${p.families[0] || ""}`;
  const buckets = new Map<string, EnrichedProduct[]>();
  for (const p of all) {
    if (!p.available || p.price <= 0) continue;
    const bucket = buckets.get(keyOf(p));
    if (bucket) bucket.push(p);
    else buckets.set(keyOf(p), [p]);
  }
  for (const bucket of buckets.values()) bucket.sort((a, b) => a.price - b.price);

  return (product: EnrichedProduct, limit: number): EnrichedProduct[] => {
    const bucket = buckets.get(keyOf(product)) || [];
    const at = bucket.findIndex((p) => p.price >= product.price);
    const start = at === -1 ? bucket.length : at;
    const out: EnrichedProduct[] = [];
    for (let d = 0; d < bucket.length && out.length < limit; d++) {
      for (const p of d === 0 ? [bucket[start]] : [bucket[start - d], bucket[start + d]]) {
        if (p && p.brandSlug !== product.brandSlug && out.length < limit) out.push(p);
      }
    }
    return out;
  };
}
