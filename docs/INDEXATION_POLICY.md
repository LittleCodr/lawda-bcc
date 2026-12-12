# Octopus Perfumes — Indexation & Crawl Budget Policy

**Canonical Domain:** `https://octopusperfume.in`

---

## 1. Product Indexation (`isIndexableProduct`)
- **Index (`index, follow` + in `sitemap.xml`, `sitemap_perfumes.xml`, `feed.csv`, `feed.xml`):**
  - `product_type` matches `Perfume`, `Perfume & Cologne`, or `perf`
  - Excludes blotter strips / gift cards
  - Valid INR price `> 0`, non-empty title & handle (`16,478` perfumes)
- **Noindex (`noindex, follow` + excluded from sitemaps & product feeds):**
  - Legacy non-perfume keepsakes/jewelry/accessories (`627` items in `products.json`: `Everlasting`, `Hair Accessories`, `Earrings`, `Personalised`, `Non Personalised`, empty-type jewelry) remain accessible at HTTP 200 for existing links without diluting fragrance relevance or Merchant Center compliance.

## 2. Brand Hub Indexation (`isIndexableBrand`)
- **Index (`index, follow` + in `sitemap_brands.xml`):**
  - Normalized brand houses with **>= 2** eligible perfumes (`BRAND_INDEXATION_MIN_PRODUCTS = 2`), excluding consolidated in-house duplicate slug `octopus-perfumes-by-harsh-beniwal` (permanently redirected to `/harsh-beniwal/octopus/perfumes`).
- **Noindex (`noindex, follow` + excluded from `sitemap_brands.xml`):**
  - Single-SKU thin vendor pages (`count === 1`) remain browsable without index bloat; their single fragrance is directly indexed on its canonical product URL and within collection filters.

## 3. Collection & Category Indexation
- **Index (`index, follow` + in `sitemap_collections.xml`):**
  - Curated `STATIC_COLLECTIONS` with genuine perfume inventory (`all`, `perfumes`, `men`, `women`, `unisex`, `middle-eastern-perfumes`, `designer-perfumes`, `niche-perfumes`, `luxury-perfumes`, `bestsellers`, `new-arrivals`, `miniatures`, `discovery-sets`, `gift-sets`, concentration, size, scent-family, budget, occasion, and season pages).
- **Permanent Consolidation (`308` via `next.config.ts` & `permanentRedirect`):**
  - `/collections/harsh-beniwal` & `/collections/octopus-perfumes` → `/harsh-beniwal/octopus/perfumes`
  - All `/collections/{brand}` exact-brand duplicates (76+ handles including `coach`, `gucci`, `prada`, `hugo-boss`, `salvatore-ferragamo-1`) → `/brands/{canonical-brand-slug}`
  - Duplicate collection aliases (`best-sellers`, `men-collection`, `women-collection`, `aroma-of-middle-east`, `minis`, `discover`) → canonical collections.
- **Noindex (`noindex, follow` + excluded from `sitemap_collections.xml`):**
  - Legacy Shopify promo/typo/jewelry collections from `collections.json` (`fragrance10`, `deo500`, `extra1000-1`, `thankyou`, `frontpage`, `disovery`, `charita-mangalsutra`, `mrinalini-mangalsutra`).

## 4. Faceted Filters, Sorting, Pagination & Utility Routes
- Handled cleanly in Edge `middleware.ts` via HTTP `X-Robots-Tag: noindex, follow` + static HTML `<link rel="canonical">` back to the clean collection/brand/product path:
  - `/collections/*` and `/brands/*` with `?sort=`, `?page=`, `?brands=`, `?tiers=`, `?genders=`, `?concentrations=`, `?sizes=`, `?families=`, `?occasions=`, `?seasons=`, `?minPrice=`, `?maxPrice=`, `?inStockOnly=`, `?discountedOnly=`, `?q=`
  - `/products/*?variant=*` (canonicalizes cleanly to base product URL without duplicate variant indexation)
- **Utility routes (`/search`, `/track`, `/account`, `/auth`, `/cart`, `/checkout`, `/payu-proxy`):**
  - Explicitly `noindex` via Next.js layout metadata AND `X-Robots-Tag: noindex`.
  - `/search`, `/track`, `/account`, `/auth`, and `/cart` are **NOT** disallowed in `robots.txt` so Googlebot can crawl and de-index previously indexed utility URLs cleanly; `/api/`, `/checkout/`, `/payu-proxy/` remain disallowed.
