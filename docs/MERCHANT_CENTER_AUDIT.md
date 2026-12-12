# Google Merchant Center & Product Feed Audit

**Target Market:** India (`IN`) · Currency `INR`  
**Feed Endpoints:**
- Primary Complete CSV Feed: `https://octopusperfume.in/feed.csv` (generated at build via `scripts/generate-feed-csv.mjs` into `public/feed.csv`)
- Dynamic Paginated XML RSS Feed: `https://octopusperfume.in/feed.xml` (supports `?page=1..N&limit=1000`) and alias `https://octopusperfume.in/api/feeds/google-shopping.xml`

---

## 1. Issues Discovered & Repaired

| Issue | Previous State | Fix Implemented |
|---|---|---|
| **Canonical Domain Mismatch** | Both `generate-feed-csv.mjs` and `app/feed.xml/route.ts` emitted `https://www.octopusperfume.in/...` while `next.config.ts` permanently redirected `www` → apex (`308`). | Standardized `DOMAIN = "https://octopusperfume.in"` across both `feed.csv` and `feed.xml`. |
| **HB Product Link Hops** | Feed `<g:link>` pointed Octopus Harsh Beniwal SKUs to `/products/{handle}` instead of `/harsh-beniwal/octopus/perfumes/{handle}`. | Routed HB products directly to `https://octopusperfume.in/harsh-beniwal/octopus/perfumes/{handle}`. |
| **Non-Perfume Leakage in XML** | `app/feed.xml/route.ts` did not filter `product_type`, exporting jewelry/necklaces alongside fragrances. | Enforced `isEligiblePerfumeFeedProduct` filtering (`Perfume`, `Perfume & Cologne`, `perf`, excluding blotter/gift cards). |
| **Fabricated MPN Identifiers** | `generate-feed-csv.mjs` fell back to `variant.id` in `<g:mpn>` when no MPN existed, while setting `identifier_exists = no`. | Removed fabricated `variant.id` MPNs; `<g:mpn>` is only emitted when real `gtin` + manufacturer `sku` exist (`0` GTINs currently in `products.json`, so `identifier_exists = no` with empty `gtin`/`mpn`). |
| **Hardcoded Wrong Size `"100ml"`** | Single-variant rows without variant titles defaulted `size` to `"100ml"` even for 50ml bottles or 1ml–2ml vials. | Added regex extraction from product titles (`ml`, `g`, `oz`, `x Nml`) and left `size` empty when absent rather than fabricating `"100ml"`. |
| **Policy & Shipping Consistency** | Returns page (`1 Day`) conflicted with JSON-LD (`7 Days`), and shipping page mentioned `"3-5 days personalized crafting"` / `"free above ₹1500"`. | Aligned shipping (`0.00 INR` prepaid Pan-India, `1–2d` handling, `2–5d` transit) and returns (`7 days` unopened sealed items, free return) across storefront, JSON-LD, and Merchant feeds. |

## 2. Missing Merchant Identifiers Requiring Owner Input
- **`gtin` (UPC/EAN/JAN):** Currently `0 / 16,478` perfumes carry a barcode in `lib/data/products.json` (`withGtin: 0`). Products submit cleanly with `identifier_exists = no` until real manufacturer barcodes (EAN-13 / UPC-12) are added to `products.json`. **No synthetic GTINs were generated.**
- **Merchant Center Dashboard Verification (Owner-Controlled):** Live GMC account diagnostics, Free Listings opt-in status, and Shipping/Return program settings inside Google Merchant Center UI require merchant account credentials (`https://merchants.google.com`). Once `octopusperfume.in/feed.csv` is fetched inside GMC, verify approval status in the Diagnostics tab.
