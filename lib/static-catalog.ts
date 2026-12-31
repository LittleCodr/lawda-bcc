import type {
  BrandSummary,
  BrandTier,
  Concentration,
  EnrichedProduct,
  FacetCounts,
  FacetOption,
  FragranceGender,
  FragranceNotes,
  ProductImageItem,
  ProductSummary,
  ProductVariantSummary,
  SizeBucket,
} from "./catalog-types";

interface CompactCatalogPayload {
  dicts: {
    bt: BrandTier[];
    g: FragranceGender[];
    c: Concentration[];
    cs: string[];
    sb: SizeBucket[];
    f: string[];
    oc: string[];
    se: string[];
  };
  // [id, handle, title, brand, brandSlug, btIdx, gIdx, cIdx, csIdx, primarySize, sbIdxs, fIdxs, ocIdxs, seIdxs, price, compareAtPrice, discountPct, flags, image, secondaryImage, createdAt, variants]
  items: Array<
    [
      string,
      string,
      string,
      string,
      string,
      number,
      number,
      number,
      number,
      string,
      number[],
      number[],
      number[],
      number[],
      number,
      number,
      number,
      number,
      string,
      string,
      string,
      Array<[string, string, number, number, number]>,
    ]
  >;
}

let cachedCatalogPromise: Promise<ProductSummary[]> | null = null;

export async function loadStaticCatalog(): Promise<ProductSummary[]> {
  if (cachedCatalogPromise) return cachedCatalogPromise;

  cachedCatalogPromise = (async () => {
    const res = await fetch("/data/catalog-index.json", { cache: "force-cache" });
    if (!res.ok) {
      throw new Error(`Failed to load catalog index (${res.status})`);
    }
    const raw = (await res.json()) as CompactCatalogPayload;
    const { dicts, items } = raw;

    return items.map((row) => {
      const flags = row[17];
      const available = (flags & 1) !== 0;
      const isFlagship = (flags & 2) !== 0;
      const isBestseller = (flags & 4) !== 0;
      const isNewArrival = (flags & 8) !== 0;
      const isGiftSet = (flags & 16) !== 0;
      const isMiniature = (flags & 32) !== 0;

      const cp = row[15];
      const secondaryImg = row[19];

      return {
        id: row[0],
        handle: row[1],
        title: row[2],
        brand: row[3],
        brandSlug: row[4],
        brandTier: dicts.bt[row[5]] || "designer",
        isPerfume: true,
        isFlagship,
        gender: dicts.g[row[6]] || "Unisex",
        concentration: dicts.c[row[7]] || "Perfume",
        concentrationShort: dicts.cs[row[8]] || "Perfume",
        primarySize: row[9] || "Standard",
        sizeBuckets: row[10].map((idx) => dicts.sb[idx]).filter(Boolean),
        families: row[11].map((idx) => dicts.f[idx]).filter(Boolean),
        occasions: row[12].map((idx) => dicts.oc[idx]).filter(Boolean),
        seasons: row[13].map((idx) => dicts.se[idx]).filter(Boolean),
        price: row[14],
        compareAtPrice: cp > 0 ? cp : null,
        discountPct: row[16],
        available,
        isGiftSet,
        isMiniature,
        isBestseller,
        isNewArrival,
        image: row[18] || "/placeholder.svg",
        secondaryImage: secondaryImg || null,
        createdAt: row[20] || "2026-01-01",
        notes: null,
        variants: (row[21] || []).map((v) => ({
          id: v[0],
          title: v[1],
          option1: v[1],
          price: v[2],
          compareAtPrice: v[3] > 0 ? v[3] : null,
          available: v[4] === 1,
        })),
      } satisfies ProductSummary;
    });
  })().catch((err) => {
    cachedCatalogPromise = null;
    throw err;
  });

  return cachedCatalogPromise;
}

export async function searchStaticCatalog(query: string, limit = 10) {
  const catalog = await loadStaticCatalog();
  const q = query.trim().toLowerCase();
  if (!q) {
    return {
      query: "",
      total: catalog.length,
      products: catalog.slice(0, limit),
      brands: [] as BrandSummary[],
    };
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const scored: Array<{ p: ProductSummary; score: number }> = [];
  const brandMap = new Map<string, BrandSummary>();

  for (const p of catalog) {
    const bLower = p.brand.toLowerCase();
    if (bLower.includes(q)) {
      const existing = brandMap.get(p.brandSlug);
      if (existing) {
        existing.count += 1;
        if (p.price > 0 && p.price < existing.minPrice) existing.minPrice = p.price;
        if (p.price > existing.maxPrice) existing.maxPrice = p.price;
      } else {
        brandMap.set(p.brandSlug, {
          name: p.brand,
          slug: p.brandSlug,
          tier: p.brandTier,
          count: 1,
          minPrice: p.price,
          maxPrice: p.price,
          sampleImage: p.image,
        });
      }
    }

    const hay = `${p.title} ${p.brand} ${p.concentration} ${p.gender} ${p.families.join(" ")}`.toLowerCase();
    if (!tokens.every((t) => hay.includes(t))) continue;

    let score = 0;
    const tLower = p.title.toLowerCase();
    if (tLower === q) score += 100;
    else if (tLower.startsWith(q)) score += 60;
    else if (tLower.includes(q)) score += 35;
    if (bLower.includes(q)) score += 25;
    if (p.available) score += 15;
    if (p.isFlagship) score += 20;
    if (p.isBestseller) score += 8;
    scored.push({ p, score });
  }

  scored.sort((a, b) => b.score - a.score || b.p.discountPct - a.p.discountPct);

  const brands = Array.from(brandMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    query: q,
    total: scored.length,
    products: scored.slice(0, limit).map((x) => x.p),
    brands,
  };
}

export function hashHandleShard(handle: string): number {
  let h = 2166136261;
  const s = handle.toLowerCase();
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 128;
}

export interface ProductDetailShardEntry {
  rv?: string;
  pt?: string;
  tg?: string[];
  im?: ProductImageItem[];
  ch?: string;
  pd?: string;
  nt?: FragranceNotes | null;
  or?: string;
  ip?: string;
  mf?: string;
  mk?: string;
  vr?: ProductVariantSummary[];
}

export async function loadProductDetail(handle: string): Promise<ProductDetailShardEntry> {
  const res = await fetch(`/data/pd/${hashHandleShard(handle.trim())}.json`, { cache: "force-cache" });
  if (!res.ok) return {};
  const shard = (await res.json()) as Record<string, ProductDetailShardEntry>;
  return shard[handle] || shard[handle.toLowerCase()] || {};
}

export async function loadFullProductByHandle(handle: string): Promise<{
  product: EnrichedProduct;
  summary: ProductSummary;
  similarProducts: ProductSummary[];
  sameBrandProducts: ProductSummary[];
} | null> {
  const clean = handle.trim().toLowerCase();
  const shardIdx = hashHandleShard(clean);

  const [catalog, shardRes] = await Promise.all([
    loadStaticCatalog(),
    fetch(`/data/pd/${shardIdx}.json`, { cache: "force-cache" }),
  ]);

  const summary = catalog.find((p) => p.handle.toLowerCase() === clean);
  if (!summary) return null;

  let shardMap: Record<string, ProductDetailShardEntry> = {};
  if (shardRes.ok) {
    shardMap = (await shardRes.json()) as Record<string, ProductDetailShardEntry>;
  }
  const d = shardMap[summary.handle] || shardMap[clean] || {};

  const enriched: EnrichedProduct = {
    ...summary,
    variants: Array.isArray(d.vr) && d.vr.length > 0 ? d.vr : summary.variants,
    notes: d.nt ?? summary.notes,
    rawVendor: d.rv || summary.brand,
    productType: d.pt || "Perfume",
    tags: Array.isArray(d.tg) ? d.tg : [],
    images:
      Array.isArray(d.im) && d.im.length > 0
        ? d.im
        : [{ src: summary.image, alt: summary.title }],
    cleanHtml: d.ch || "",
    plainDescription: d.pd || `${summary.title} by ${summary.brand}`,
    origin: d.or,
    importer: d.ip,
    manufacturer: d.mf,
    marketedBy: d.mk,
  };

  const targetFamSet = new Set(summary.families);
  const similarProducts = catalog
    .filter(
      (p) =>
        p.handle !== summary.handle &&
        p.available &&
        p.brandSlug !== summary.brandSlug &&
        (p.gender === summary.gender || p.families.some((f) => targetFamSet.has(f)))
    )
    .slice(0, 10);

  const sameBrandProducts = catalog
    .filter(
      (p) =>
        p.brandSlug === summary.brandSlug &&
        p.handle !== summary.handle &&
        p.available
    )
    .slice(0, 10);

  return {
    product: enriched,
    summary,
    similarProducts,
    sameBrandProducts,
  };
}

export async function findStaticProductByHandle(handle: string): Promise<ProductSummary | null> {
  const catalog = await loadStaticCatalog();
  const clean = handle.trim().toLowerCase();
  return catalog.find((p) => p.handle.toLowerCase() === clean) || null;
}

export function computeStaticFacetCounts(items: ProductSummary[]): FacetCounts {
  const brandMap = new Map<string, FacetOption>();
  const tierMap = new Map<string, FacetOption>();
  const genderMap = new Map<string, FacetOption>();
  const concMap = new Map<string, FacetOption>();
  const sizeMap = new Map<string, FacetOption>();
  const famMap = new Map<string, FacetOption>();
  const occMap = new Map<string, FacetOption>();
  const seaMap = new Map<string, FacetOption>();

  const bump = (map: Map<string, FacetOption>, value: string, label = value) => {
    if (!value) return;
    const ex = map.get(value);
    if (ex) ex.count += 1;
    else map.set(value, { value, label, count: 1 });
  };

  let minPrice = Infinity;
  let maxPrice = 0;
  let totalInStock = 0;
  let totalDiscounted = 0;

  for (const p of items) {
    if (p.price < minPrice) minPrice = p.price;
    if (p.price > maxPrice) maxPrice = p.price;
    if (p.available) totalInStock += 1;
    if (p.discountPct > 0) totalDiscounted += 1;
    bump(brandMap, p.brandSlug, p.brand);
    bump(tierMap, p.brandTier, p.brandTier);
    bump(genderMap, p.gender, p.gender);
    bump(concMap, p.concentration, p.concentration);
    for (const s of p.sizeBuckets) bump(sizeMap, s, s);
    for (const f of p.families) bump(famMap, f, f);
    for (const o of p.occasions) bump(occMap, o, o);
    for (const s of p.seasons) bump(seaMap, s, s);
  }

  const toSorted = (m: Map<string, FacetOption>) =>
    Array.from(m.values()).sort((a, b) => b.count - a.count);

  return {
    brands: toSorted(brandMap),
    tiers: toSorted(tierMap),
    genders: toSorted(genderMap),
    concentrations: toSorted(concMap),
    sizes: toSorted(sizeMap),
    families: toSorted(famMap),
    occasions: toSorted(occMap),
    seasons: toSorted(seaMap),
    minPrice: Number.isFinite(minPrice) ? minPrice : 0,
    maxPrice,
    totalInStock,
    totalDiscounted,
  };
}
