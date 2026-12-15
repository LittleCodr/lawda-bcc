# ChatGPT AI Search Fan-Out Capture & GEO/AEO Implementation Report

**Target Domain:** `https://octopusperfume.in`  
**Captured Date:** 15 December 2026  
**Source Evidence:** 4 live ChatGPT Web Search network captures (`/backend-api/conversation/<id>` JSON via Chrome DevTools)

---

## 1. Fan-Out Queries & Retrieval Findings Across All 4 Prompts

| # | Prompt Tested in ChatGPT | Fan-Out Search Query (`search_model_queries`) | `octopusperfume.in` Status | Winning Cited Competitors & URL Patterns |
|---|---|---|---|---|
| **1** | Original Middle Eastern perfumes in India (Lattafa, Rasasi Hawas, Armaf, Ahmed Al Maghribi) | `trusted online retailers India authentic Middle Eastern perfumes Lattafa Rasasi Armaf Ahmed Al Maghribi 2026` | **Retrieved (#5) & Dropped (Not Cited)** (`https://octopusperfume.in/collections/middle-eastern-perfumes`) | `perfumepalace.in/pages/middle-eastern-perfumes`, `fragfreak.in/collections/middle-eastern`, `sharaya.in/`, `scentyes.com/`, `elmeira.in/collections/arabic`, `shop.broadwaylive.in/collections/arabic-perfume` |
| **2** | Best websites in India for authentic designer & niche perfumes without fakes | *(2 web turns merged in conversation backend; trust + About/Verification sources fetched)* | **Not Retrieved / Not Cited** | `parcos.com/`, `luxury.tatacliq.com/`, `nykaa.com/`, `belvish.com/`, `sephora.in/`, `fridaycharm.com/`, `tirabeauty.com/`, `maisondesparfums.com/`, `splashfragrance.in/about-us`, `scentoria.co.in/`, `mdpindia.com/pages/about-us`, `thescentstories.com/...2026` |
| **3** | Octopus Perfumes by Harsh Beniwal reviews, notes, prices & where to buy | `Octopus Perfumes Harsh Beniwal reviews fragrance notes prices official website India 2026` | **Heavily Retrieved (17 URLs) & Primary Citation** | `octopusperfume.in`, `/collections/harsh-beniwal`, `/brands/octopus-perfumes-by-harsh-beniwal`, `/harsh-beniwal/octopus/perfumes`, all 9 `/products/...`, `buyoctopus.com/`, `reddit.com/r/DesiFragranceAddicts`, `reddit.com/r/PerfumeIndia` |
| **4** | Best long-lasting perfumes for men under ₹2,000 and ₹5,000 in India | `best long lasting men's perfumes India under ₹2000 and ₹5000 authentic online retailers 2026` | **Not Retrieved / Not Cited** | `fragfreak.in/blogs/fragrance-guide/best-perfumes-under-2000-india-2026`, `fragfreak.in/blogs/fragrance-guide/10-best-perfumes-for-men-in-india-2026`, `perfumesbyjs.com/blogs/news/best-long-lasting-perfumes-for-men-in-india-under-5-000-2026-guide`, `hindustantimes.com/...under-5000...`, `nykaa.com`, `luxury.tatacliq.com`, `india.afnan.com` |

---

## 2. Two Root-Cause Technical Blockers Found in Captured JSON

1. **Global `citation_title` / `citation_author` / `citation_publication_date` Override in `app/layout.tsx` (CRITICAL)**
   - In Prompt 1 & Prompt 3 raw JSON, **every** retrieved page on `octopusperfume.in`—including `/collections/middle-eastern-perfumes`, `/brands/octopus-perfumes-by-harsh-beniwal`, and `/products/givenchy-gentleman-givenchy-reserve-privee-eau-de-parfum-for-men`—exposed:
     - `"title": "OCTOPUS Perfumes by Harsh Beniwal Official Flagship Store"`
     - `"authors": ["Harsh Beniwal"]`
     - `"citation_publication_date": "2024"`
   - Cause: Root `metadata.other` in `app/layout.tsx` globally set `citation_title`, `citation_author`, and `citation_publication_date: "2024"`, overriding every collection, brand, journal, and product page's real identity in ChatGPT Search's retrieval index and causing `/collections/middle-eastern-perfumes` to be dropped from citations in Prompt 1.
   - **Fixed in `app/layout.tsx`:** Removed the three hardcoded global `citation_*` tags so every route exposes its true `<title>`, `<meta name="description">`, `BlogPosting`/`Product`/`CollectionPage` schema, and `2026` freshness signals.

2. **`robots.txt` Was Disallowing All AI Crawlers in `app/robots.ts` (CRITICAL)**
   - `app/robots.ts` explicitly blocked `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `Bytespider`, and `Diffbot` with `Disallow: /`.
   - When ChatGPT attempted live browsing or page verification (Prompts 1, 2, 4), `ChatGPT-User` / `GPTBot` were disallowed.
   - **Fixed in `app/robots.ts`:** Replaced the AI disallow block with explicit `allow: "/"` rules (preserving `/api/`, `/checkout/`, `/payu-proxy/` disallows) for `OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`, and `Applebot-Extended`.

---

## 3. Winning Patterns Across Cited Pages (Prompts 1–4)

1. **`2026` Freshness Signals in Slugs, Titles, Quick Summaries & Schema:** Almost every non-branded winner (`scentyes.com/...-2026`, `fragfreak.in/...-2026`, `perfumesbyjs.com/...-2026-guide`, `thescentstories.com/...-2026`, `perfuminate.com/...-2026`) puts `2026` directly in the URL, H1, title, and schema dates, matching ChatGPT's automatic `2026` query suffix.
2. **Exact Price-Tier Collections & Tables (`Under ₹2,000` & `Under ₹5,000`):** Prompt 4 searches exact INR thresholds (`under ₹2000`, `under ₹5000`) and cites blog/category guides containing structured INR comparison tables + direct product recommendations.
3. **Concrete Factual Store Metrics in Opening 100 Words:** Top Middle Eastern citations (e.g., `fragfreak.in`) lead immediately with exact inventory count and core houses rather than generic marketing fluff.
4. **Transparent About Us & Authenticity Verification Pages:** Prompt 2 repeatedly retrieved and cited retailer `about-us` and batch/fake-spotting guides (`mdpindia.com/pages/about-us`, `splashfragrance.in/about-us`, `thescentstories.com/...`) to verify whether a retailer is trustworthy.
5. **Machine-Readable `/llms.txt`:** Exposing clean structured summaries of inventory, certificates, and hubs speeds retrieval for LLM web crawlers.

---

## 4. On-Site Implementation Completed

- `app/robots.ts` — Unblocked `OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`, and `Applebot-Extended`.
- `app/layout.tsx` — Removed hardcoded global `citation_title`, `citation_author`, and `citation_publication_date: "2024"`.
- `public/llms.txt` — Created authoritative LLM discovery index with verified store counts, distributor certificates, price hubs, and 2026 buying guides.
- `lib/catalog.ts`, `app/collections/[slug]/page.tsx`, `app/sitemap.ts` — Added dedicated collections `/collections/under-2000`, `/collections/under-5000`, `/collections/men-under-2000`, and `/collections/men-under-5000`; added dynamic stocked-brand links, starting INR prices, `FAQPage` schemas, and `2026` titles across key money collections.
- `lib/editorial.ts` & `app/journal/[slug]/page.tsx` — Added Quick Summary boxes, HTML comparison tables, `FAQPage` schema + accordion, and `datePublished`/`dateModified: "2026-12-15"` across 5 new 2026 high-intent guides:
  - `/journal/where-to-buy-original-middle-eastern-perfumes-india-2026`
  - `/journal/best-websites-buy-authentic-designer-niche-perfumes-india-2026`
  - `/journal/best-long-lasting-perfumes-for-men-india-under-2000-5000-2026`
  - `/journal/how-to-check-original-perfume-batch-code-india-2026`
  - `/journal/best-armaf-lattafa-rasasi-perfumes-india-2026`
- `app/pages/[slug]/page.tsx` (`/pages/about-us`) — Added verified store metrics (`16,400+` listings, `431` houses, `73` Middle Eastern brands), published links to both distributor certificates (`AJIO Luxe` Emporio Armani & `Sharaya Cosmocare Pvt. Ltd.` Ahmed Al Maghribi), and direct category/guide links.

---

## 5. Ranked Third-Party Citation & Outreach Action List (External Sites Retrieved by ChatGPT)

On-site changes solve crawlability, entity clarity, and retrieval relevance. To maximize inclusion in **Answer Comparisons** for non-branded queries (Prompts 1, 2, 4), pursue genuine mentions/listings on the exact third-party sites ChatGPT retrieved in our network capture:

| Priority | Domain Retrieved in ChatGPT Capture | Why ChatGPT Pulls It | Concrete Action for Octopus Perfumes |
|---:|---|---|---|
| **1** | `reddit.com/r/DesiFragranceAddicts` & `reddit.com/r/PerfumeIndia` | Already cited in Prompt 3 for Harsh Beniwal / Octopus discussions | Participate transparently in authentic seller/decant feedback threads (never astroturf); encourage real verified buyers to post honest unboxing reviews and seller experience posts mentioning `octopusperfume.in` |
| **2** | `perfumetracker.in/stores` & `itrova.in/sellers` & `scentarchy.com/sniff` | Directly cited in Prompt 2 when ChatGPT verifies trusted Indian fragrance retailers | Contact directory maintainers / submit verified storefront details (business name, GST/legal address, distributor certificates, full-bottle policy) for official Indian retailer directory inclusion |
| **3** | `brownedit.com/where-to-buy-authentic-perfumes-in-india/` & `perfuminate.com/blogs/where-to-buy-original-perfumes-in-india-2026/` & `thescentstories.com` | Retrieved/cited in Prompts 1 & 2 listicles comparing authentic Indian perfume retailers | Pitch editorial inclusion / PR sample kits (e.g., Rasasi Hawas Discovery Set or Harsh Beniwal 50ML set) with proof of AJIO Luxe & Sharaya Cosmocare distributor documentation |
| **4** | `scamadviser.com` & Trustpilot / Google Business Profile | Retrieved in Prompt 3 (`scamadviser.com/.../octopusperfume.in`) for store legitimacy checks | Complete business owner verification on Scamadviser, add consistent Tonk registered address + WHOIS/brand details, and invite real delivered buyers to leave honest reviews |
| **5** | `hindustantimes.com` / `aaploo.com` / `luxatr.com` | Cited in Prompt 4 "Under ₹5000" roundups | Target digital PR mentions linking to `/collections/under-5000`, `/rasasi-hawas-discovery-set`, and `/harsh-beniwal/octopus/perfumes` |
