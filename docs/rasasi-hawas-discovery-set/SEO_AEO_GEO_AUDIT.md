# Rasasi Hawas Series Discovery Set — SEO, AEO, GEO & Technical Implementation Audit

**Canonical URL:** `https://octopusperfume.in/rasasi-hawas-discovery-set`  
**Implementation Date:** December 12, 2026

---

## 1. SEO & Routing Implementation
- **Permanent Canonical URL:** `/rasasi-hawas-discovery-set` served as pure SSG (`export const revalidate = false`) via `app/rasasi-hawas-discovery-set/page.tsx`.
- **Canonical Consolidation & Redirects:**
  - `lib/seo.ts`: `getCanonicalProductPath("rasasi-hawas-discovery-set")` maps directly to `/rasasi-hawas-discovery-set`.
  - `next.config.ts`: Edge `308` redirects from `/products/rasasi-hawas-discovery-set`, `/products/rasasi-hawas-series-discovery-set`, and `/rasasi-hawas-series-discovery-set` to `/rasasi-hawas-discovery-set`.
- **Catalog, Sitemap & Google Merchant Feed Coverage:**
  - Prepend in `lib/data/products.json` (`id: 9900001001`, 2 variants: `5 × 5ml` @ `₹1,299`, `5 × 10ml` @ `₹2,299`).
  - Exported automatically into `public/feed.csv` (`scripts/generate-feed-csv.mjs`) and `/feed.xml` pointing to `https://octopusperfume.in/rasasi-hawas-discovery-set` with `identifier_exists=no` (no fabricated GTINs) and `0.00 INR` India standard shipping.
  - Indexed in `app/sitemap.ts` (`priority: 0.95`) and `sitemap_perfumes.xml`.

---

## 2. Structured Data (JSON-LD) Implemented
Rendered server-side inside `app/rasasi-hawas-discovery-set/page.tsx`:
1. `ProductGroup` + `hasVariant` (`5 × 5ml` `RAS-HW-DISC-5X5` and `5 × 10ml` `RAS-HW-DISC-5X10`), matching visible INR pricing and availability, zero fabricated ratings or GTINs.
2. `BreadcrumbList` (`Home -> Rasasi -> Discovery Sets -> Rasasi Hawas Series Discovery Set`).
3. `FAQPage` matching all 12 visible Q&As verbatim.
4. `ItemList` listing all 5 included Rasasi Hawas EDP scents (`For Him`, `Ice`, `Black`, `Fire`, `Elixir`).
5. `Offer` (`INR`, `NewCondition`, `InStock`, `Octopus Perfumes` seller, `STANDARD_SHIPPING_DETAILS`, `STANDARD_RETURN_POLICY`).

---

## 3. AEO & GEO Optimization
- **120-Word Direct-Answer Opening:** Immediately answers what the discovery set is, exact 5 scents included, spray vial size (`5 × 5ml` / `5 × 10ml`), curated decant origin, and ideal Indian buyer.
- **Entity Disambiguation:** Explicitly distinguishes **Rasasi Perfumes Industry L.L.C.** (manufacturer, Dubai 1979) from **Octopus Perfumes** (Indian curator/seller at `octopusperfume.in`), eliminating false official-coffret ambiguity.
- **Comparison Matrix & Note Pyramids:** Structured factual cards + HTML comparison table extractable cleanly by AI Answer Engines.

---

## 4. Internal Linking & Supporting Topical Guides Added
- **Brand Hub:** `/brands/rasasi` features an above-the-fold discovery banner linking directly to `/rasasi-hawas-discovery-set` and `/collections/rasasi-hawas-collection`.
- **Collection Hub:** Created `/collections/rasasi-hawas-collection` inside `lib/catalog.ts` + `app/sitemap.ts`.
- **Navigation & Footer:** Added direct links inside `components/Navbar.tsx` and `components/Footer.tsx`.
- **Editorial Authority (`lib/editorial.ts`):** Published 3 new non-overlapping guides linking cleanly to `/rasasi-hawas-discovery-set`:
  - `/journal/rasasi-hawas-collection-complete-guide`
  - `/journal/rasasi-hawas-vs-hawas-ice-vs-black-comparison`
  - `/journal/why-perfume-discovery-sets-are-worth-buying`

---

## 5. CRO, Conversion & Analytics Instrumentation
- **Variant & Checkout Flow:** Variant selector (`5 × 5ml` vs `5 × 10ml`), quantity stepper, `Add Discovery Set to Bag`, instant `Buy Now` routing to `/checkout` (Razorpay prepaid UPI/cards), India 6-digit pincode estimator, and mobile sticky CTA.
- **Tracking (`lib/analytics.ts`):** Fires GA4 + Meta Pixel events for `view_item`, `select_item` (gallery clicks), `add_to_cart`, and `begin_checkout`.
- **Authenticity & Reviews:** Zero fabricated testimonials or scarcity countdowns; connects to real Firestore `reviews` collection.
