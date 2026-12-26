# Octopus Perfumes (`buyoctopusperfume.in`) — Owner Action Checklist

**Target Live Domain:** `https://buyoctopusperfume.in`  
**Hosting & Backend:** GitHub Pages (`LittleCodr/lawda-bcc`) + Cloudflare Proxy/DNS/SSL + Cloudflare Worker API (`https://octopusperfumes-api.littlecodr.workers.dev`)  
**Legal Entity:** `OCTOPUS PERFUME PRIVATE LIMITED` | **CIN:** `U47722HR2025PTC133011` | **GSTIN:** `06AAECO7617A1ZR`  

Everything in the codebase, Cloudflare DNS/SSL/Email Routing, Brevo domain/sender authentication (`orders@buyoctopusperfume.in`), and GitHub Pages deployment is live. The items below require **your own dashboard logins** (Google, Firebase, Microsoft Bing, PayU/Razorpay, and external SEO platforms).

---

## 1. Immediate / Right Now (Required for Logins, Emails & Checkout)

### A. Clear Cached DNS on Your Own Devices (If Browser Shows "Your connection isn't private")
Global DNS (`1.1.1.1`, `8.8.8.8`, `9.9.9.9`) already resolves `buyoctopusperfume.in` to Cloudflare SSL (`104.21.68.103`, `172.67.193.231`), while older local Mac/browser caches may still hold GitHub's pre-proxy IP for a few minutes.

1. Run in macOS Terminal:
   ```bash
   sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder
   ```
2. In Microsoft Edge (or Chrome), open `edge://net-internals/#dns` → click **Clear host cache**, then open `edge://net-internals/#sockets` → click **Flush socket pools**.
3. Open `https://buyoctopusperfume.in/` in a fresh tab.

### B. Firebase Console — Add Authorized Domain (For Google Sign-In & Auth)
Without this, Google Sign-In / Auth popups fail on the new domain.

1. Open [Firebase Console](https://console.firebase.google.com/) → project **`octopusperfumes`** (Project ID `octopusperfumes`, Sender/Project Number `647675431879`).
2. Go to **Authentication → Settings → Authorized domains → Add domain**.
3. Add both:
   - `buyoctopusperfume.in`
   - `www.buyoctopusperfume.in`
4. Keep `octopusperfumes.firebaseapp.com` intact (do not remove it).

### C. Payment Gateway Setup (`PayU Live — Key BfDKZe` Active; `Razorpay` & `Cashfree` On Hold)
The GitHub Pages build (`NEXT_PUBLIC_PAYMENT_GATEWAY=payu`) routes checkout through PayU (`octopusperfumes-api` `/api/payu/hash`, `/api/payu/callback`, `/api/payu/verify`) using live verified merchant key `BfDKZe` (`octopusperfume` · `Octopusperfume.payu@mairtel`).

1. **Live Verification Completed:**
   - ₹1 test invoice `TSTINV1798261442` was paid and captured via Paytm UPI (`mihpayid: 32522819885`, `bank_ref_num: 620949879716`).
2. **PayU Business Dashboard Website URL:**
   - Confirm `https://buyoctopusperfume.in` and `https://octopusperfumes-api.littlecodr.workers.dev` are listed under Business / Website URL in your PayU dashboard.
3. **Run One End-to-End Storefront Checkout Test (`₹1` via Admin Email):**
   - Place a test checkout from `https://buyoctopusperfume.in/checkout` using `littlecodr@gmail.com` / `support@buyoctopusperfume.in` (₹1 override) and verify order confirmation email arrives from `orders@buyoctopusperfume.in`.

### D. Verify Brevo Sending + Forwarding Inbox (`littlecodr@gmail.com`)
Cloudflare Email Routing forwards `hello@`, `support@`, `bulkorders@`, `orders@buyoctopusperfume.in`, and catch-all addresses to `littlecodr@gmail.com`.

1. Send a quick email from a second Gmail account to `support@buyoctopusperfume.in` and confirm it arrives in `littlecodr@gmail.com`.
2. Submit one test inquiry on `https://buyoctopusperfume.in/pages/contact` and verify:
   - Telegram notification arrives,
   - Auto-reply/confirmation sends with `buyoctopusperfume.in` links.

---

## 2. Day 1 — Search Engine & Shopping Feeds Setup

### E. Google Search Console (`buyoctopusperfume.in`)
Cloudflare DNS **already contains** the TXT verification record copied from your previous zone:
`google-site-verification=xianwukx5qdM6F57a1iZqtj8jvsq5RmFbHapkL6sA_Q`

1. Open [Google Search Console](https://search.google.com/search-console).
2. Click **Add property** → **Domain** property → enter `buyoctopusperfume.in` (DNS verification should auto-pass via Cloudflare TXT; alternatively the URL-prefix property matches `<meta name="google-site-verification" ...>` tags already in HTML).
3. Go to **Indexing → Sitemaps** and submit **all three** sitemap URLs:
   - `https://buyoctopusperfume.in/sitemap.xml`
   - `https://buyoctopusperfume.in/sitemap_perfumes.xml`
   - `https://buyoctopusperfume.in/sitemap_perfumes_1.xml`
4. Open **URL Inspection** and manually click **Request Indexing** on your top 8–10 money pages over the first 2 days:
   - `https://buyoctopusperfume.in/`
   - `https://buyoctopusperfume.in/collections/perfumes`
   - `https://buyoctopusperfume.in/harsh-beniwal/octopus/perfumes`
   - `https://buyoctopusperfume.in/collections/middle-eastern-perfumes`
   - `https://buyoctopusperfume.in/collections/rasasi-hawas-collection`
   - `https://buyoctopusperfume.in/brands/rasasi`
   - `https://buyoctopusperfume.in/brands/afnan`
   - `https://buyoctopusperfume.in/brands/lattafa`
   - `https://buyoctopusperfume.in/brands/ahmed-al-maghribi`
   - `https://buyoctopusperfume.in/rasasi-hawas-discovery-set`
   - `https://buyoctopusperfume.in/french-avenue-eau-de-brun`
   - `https://buyoctopusperfume.in/harsh-beniwal/octopus/perfumes/overlord`

### F. Google Merchant Center (Free Listings & Shopping)
Remember **not** to run two active feeds on two domains for the same business policies at the same time (which triggers Misrepresentation).

1. Open [Google Merchant Center](https://merchants.google.com/).
2. Update your store website URL under **Business info → Website** to `https://buyoctopusperfume.in` and verify/claim it (GSC verification or `<meta name="google-site-verification" ...>` makes claiming instant).
3. Confirm **Business details** match your site footer, `/pages/contact`, `/pages/terms-conditions`, and schema 1:1:
   - **Legal Name:** `OCTOPUS PERFUME PRIVATE LIMITED` (`CIN: U47722HR2025PTC133011`, `GSTIN: 06AAECO7617A1ZR`)
   - **Support Email:** `support@buyoctopusperfume.in`
   - **Return/Exchange & Shipping policies:** Match Merchant Center Shipping (`2–5 business days` for ready-stock India orders, Free Shipping `INR 0`) and Return policy settings to `/pages/shipping-policy` and `/pages/returns-refund-policy`.
4. Pause/delete the old `octopusperfume.in` scheduled fetch feed, then add a **Scheduled Fetch** data source:
   - **Feed URL:** `https://buyoctopusperfume.in/feed.xml` (4,145 items synced strictly to built pages; zero 404s)
   - **Target Country & Language:** `India` / `English` / `INR`
   - **Schedule:** Daily fetch (e.g. `4:00 AM IST`).
5. Click **Fetch now** and check **Diagnostics** after ~15–30 minutes for any price, availability, shipping, or image warnings.

### G. Bing Webmaster Tools & ChatGPT / Perplexity Discovery
ChatGPT Search pulls heavily from **Bing's index**.

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters) → **Add a site** → `https://buyoctopusperfume.in` (you can import directly from Google Search Console once GSC is verified!).
2. Submit your sitemaps in Bing Webmaster Tools:
   - `https://buyoctopusperfume.in/sitemap.xml`
   - `https://buyoctopusperfume.in/sitemap_perfumes.xml`
3. Verify your IndexNow key URL opens cleanly: `https://buyoctopusperfume.in/1429157ab1748d9881d1cf65c013c380.txt` (already accepted `HTTP 200` on IndexNow). Re-run `node scripts/seo-indexnow.mjs` locally whenever you publish major product drops.

### H. Google Analytics 4 (`G-ZP3CXGVJGX`) & Ad Accounts
1. Open [Google Analytics](https://analytics.google.com/) for Measurement ID `G-ZP3CXGVJGX` → **Admin → Data Streams → Web stream details** → update the Stream URL to `https://buyoctopusperfume.in`.
2. Verify real-time events fire (`page_view`, `view_item`, `add_to_cart`, `begin_checkout`, `purchase`) when visiting `https://buyoctopusperfume.in`.
3. Update any active links in **Instagram Bio, WhatsApp Business Catalog, YouTube descriptions, Google Ads, or Meta Ads** to point to `https://buyoctopusperfume.in`.

---

## 3. Weeks 1–4 — Recovering & Growing Rankings Fast Without `octopusperfume.in` Redirects

Since `octopusperfume.in` is locked on GoDaddy `clientHold` (so `301` domain redirects and GSC Change-of-Address cannot run), Google discovers authority on `buyoctopusperfume.in` through **entity consistency, clean Merchant Center verification, and external backlinks/brand mentions**:

1. **Update Every Owned Social Profile & Marketplace Link (Week 1):**
   - Replace every `octopusperfume.in` link in Instagram, Facebook Page, YouTube, Linktree, X/Twitter, WhatsApp Business, and email signatures with `https://buyoctopusperfume.in`.
2. **Create Google Business Profile + Trustpilot / Trusted Review Profiles (Week 1):**
   - Claim a **Google Business Profile** (or update your existing listing's Website URL) to `https://buyoctopusperfume.in`.
   - Set up `buyoctopusperfume.in` on Trustpilot / Reviews / Crunchbase / LinkedIn Company Page under **Octopus Perfume Private Limited** (`CIN: U47722HR2025PTC133011`).
3. **Earn 10–20 Clean Indian Niche/Social Mentions & Backlinks (Weeks 2–4):**
   - Publish 1–2 genuine unboxing/comparison reels or Reddit/Fragrance-community posts mentioning exact-match queries (`buyoctopusperfume.in` + `Rasasi Hawas Discovery Set`, `French Avenue Eau De Brun India`, `Octopus Somersault / Outlaw / Mirage`).
   - Run **PR / Editorial Brand Posts** (Medium, Substack, Hashnode, YouTube descriptions, or Indian fragrance blogs) linking cleanly to your brand and pillar collection URLs (`/brands/rasasi`, `/brands/afnan`, `/brands/lattafa`, `/collections/middle-eastern-perfumes`).
4. **Old Domain Recovery Check (Optional):**
   - If GoDaddy ever releases `clientHold` on `octopusperfume.in`, immediately set a `301` wildcard redirect from `https://octopusperfume.in/*` → `https://buyoctopusperfume.in/$1` in Cloudflare and run **Change of Address** inside Google Search Console.

---

## Quick Verification Summary (Already Done For You)

| Area | Status | Location / Value |
|---|---|---|
| Cloudflare Zone & NS | Active | `buyoctopusperfume.in` (`koa.ns.cloudflare.com`, `mina.ns.cloudflare.com`) |
| GitHub Pages Build & Host | Live (`HTTP/2 200`) | Repo `LittleCodr/lawda-bcc` (workflow run `51734731141`) |
| Cloudflare Universal SSL | Active | `CN=buyoctopusperfume.in`, `always_use_https: on` |
| Worker Backend API | Deployed | `https://octopusperfumes-api.littlecodr.workers.dev` |
| Email Routing & Brevo | Authenticated | `orders@buyoctopusperfume.in` (SPF + DKIM + DMARC) → `littlecodr@gmail.com` |
| Sitemaps & Product Feed | Aligned (0% 404s) | `/sitemap.xml` (`500`), `/sitemap_perfumes_1.xml` (`4,011`), `/feed.xml` (`4,145` items) |
| IndexNow Submission | Submitted (`HTTP 200`) | All `4,498` sitemap URLs pushed |
