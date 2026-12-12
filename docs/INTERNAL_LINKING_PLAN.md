# Octopus Perfumes — Internal Linking & Discovery Architecture

**Hierarchy:** `Homepage (/)` → `Collections (/collections/*) & Brands Directory (/brands)` → `Brand Hubs (/brands/{slug}) & Octopus Hub (/harsh-beniwal/octopus/perfumes)` → `Products (/products/{handle} & /harsh-beniwal/octopus/perfumes/{handle})`

---

## 1. Key Repairs & Enhancements Implemented
1. **Eliminated Redirect Hops in Internal Navigation:**
   - Updated `Navbar.tsx`, `app/page.tsx`, `HeroShowcase.tsx`, `ProductCard.tsx`, `ProductUI.tsx`, `HarshBeniwalPerfumesClient.tsx`, `diwali-gifts/page.tsx`, and `rakhi-gift-ideas/page.tsx` to link directly to canonical targets (`getCanonicalProductPath`, `getCanonicalBrandPath`, `/harsh-beniwal/octopus/perfumes`) rather than `/products/{hb}` or `/collections/harsh-beniwal`.
2. **Product-Level Contextual Cross-Links (`ProductUI.tsx`):**
   - Breadcrumbs (`Home / Brands / {Brand} / {Product}`)
   - New **Explore Related Categories** strip linking every PDP directly to:
     - House Page (`/brands/{brandSlug}` or `/harsh-beniwal/octopus/perfumes`)
     - Gender Collection (`/collections/men`, `/collections/women`, `/collections/unisex`)
     - Tier Collection (`/collections/middle-eastern-perfumes`, `/collections/niche-perfumes`, `/collections/designer-perfumes`)
     - Concentration Guide (`/journal/edp-vs-edt-vs-extrait-concentration-explained`)
   - Same-Brand & Similar Scent Profile carousels + Side-by-Side Comparison links using canonical paths.
3. **Brand Hub Cross-Links (`app/brands/[slug]/page.tsx`):**
   - Added **Popular {Brand} Fragrances** & **New Arrivals** direct product links inside brand headers to flatten crawl depth for top SKUs.
   - Connected brands to parent tier collections (`Middle Eastern`, `Designer`, `Niche`), Fragrance Journal guides, and 10 Peer Houses (`isIndexableBrand` filtered).
4. **Harsh Beniwal Hub Cross-Links (`app/harsh-beniwal/octopus/perfumes/page.tsx`):**
   - Added direct crawlable pill links to all 9 canonical Octopus product pages (`/harsh-beniwal/octopus/perfumes/{slug}`), naming `"Somersault (Summer Salt)"` explicitly.
5. **Editorial → Commercial Funnel (`app/journal/[slug]/page.tsx` & `lib/editorial.ts`):**
   - Expanded from 4 to **12 guides**, each connecting to relevant commercial collections, brand pages, and featured verified product cards.
