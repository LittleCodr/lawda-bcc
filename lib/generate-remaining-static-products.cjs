const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "out");
const productsPath = path.join(rootDir, "lib", "data", "products.json");

const DOMAIN = "https://buyoctopusperfume.in";

const HB_HANDLES = new Set([
  "overlord",
  "paradox",
  "rhapsody",
  "your-move",
  "somersault",
  "promised",
  "outlaw",
  "mirage",
  "darling-women",
]);

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cleanText(html, fallback) {
  if (!html) return fallback;
  const text = String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (text || fallback).slice(0, 300);
}

function normalizeBrand(rawVendor, handle) {
  const vendor = (rawVendor || "").trim();
  if (vendor === "Octopus Perfume" || HB_HANDLES.has(handle)) return "Octopus Perfume";
  const BRAND_MAP = {
    Bvlagri: "Bvlgari",
    Dior: "Christian Dior",
    Montblanc: "Mont Blanc",
    "Im Rasasi": "Rasasi",
    Riiffs: "RiiFFS",
    "Ibraheem Al Qurashi": "Ibraheem al Qurashi",
    "Maison Fragrance World": "Fragrance World",
    Memo: "Memo Paris",
    Roja: "Roja Parfums",
    Eze: "Eze Perfume",
    "EZE Perfume": "Eze Perfume",
    "IncredibleIndriya Beauty Essentials PVT LTD.": "Eze Perfume",
  };
  return BRAND_MAP[vendor] || vendor || "Octopus Perfumes";
}

function isPerfume(p) {
  const pType = (p.product_type || "").trim();
  const isGiftCardOrBlotter = /\bgift card\b|\bblotter\b|\bstrips\b/i.test(p.title || "");
  return /^(Perfume|Perfume & Cologne|perf)$/i.test(pType) && !isGiftCardOrBlotter;
}

function main() {
  const templatePath = path.join(outDir, "404.html");
  if (!fs.existsSync(templatePath)) {
    console.error("Missing out/404.html template; skipping post-build static HTML generation.");
    process.exit(1);
  }

  let template = fs.readFileSync(templatePath, "utf8");
  // Remove Next.js not-found noindex meta in both raw <head> and serialized Flight RSC payload
  template = template
    .replace(/<meta name="robots" content="noindex"\/?>/gi, "")
    .replace(/\\"content\\":\\"noindex\\"/g, '\\"content\\":\\"index, follow\\"');

  const productsDir = path.join(outDir, "products");
  fs.mkdirSync(productsDir, { recursive: true });

  const rawProducts = JSON.parse(fs.readFileSync(productsPath, "utf8"));
  const seen = new Set();
  let createdCount = 0;
  let skippedExisting = 0;

  for (const p of rawProducts) {
    const handle = String(p.handle || "").trim();
    if (!handle || seen.has(handle) || !isPerfume(p)) continue;
    if (
      HB_HANDLES.has(handle) ||
      handle === "rasasi-hawas-discovery-set" ||
      handle === "french-avenue-eau-de-brun"
    ) {
      continue;
    }

    const vars = (Array.isArray(p.variants) ? p.variants : []).filter((v) => Number(v.price || 0) > 0);
    if (vars.length === 0) continue;
    seen.add(handle);

    const targetPath = path.join(productsDir, `${handle}.html`);
    if (fs.existsSync(targetPath)) {
      skippedExisting++;
      continue;
    }

    const brand = normalizeBrand(p.vendor, handle);
    const titleBase = String(p.title || "Luxury Fragrance").trim();
    const seoTitle = `Buy ${titleBase} in India | Octopus Perfumes`;
    const firstVar = vars[0];
    const priceNum = Number(firstVar.price || 0);
    const descBase = cleanText(
      p.body_html,
      `Buy 100% original ${titleBase} by ${brand} in India at ₹${priceNum.toLocaleString("en-IN")} with free pan-India express shipping.`
    );
    const seoDesc = `${titleBase} by ${brand} — ₹${priceNum.toLocaleString("en-IN")} INR, In Stock. ${descBase}`.slice(0, 158);
    const canonicalUrl = `${DOMAIN}/products/${handle}`;

    const rawImg = (Array.isArray(p.images) && p.images[0] && (p.images[0].local_src || p.images[0].localPath || p.images[0].src)) || "/logo.png";
    const imgUrl = rawImg.startsWith("http") ? rawImg : `${DOMAIN}${rawImg.startsWith("/") ? "" : "/"}${rawImg}`;

    const offersJson =
      vars.length > 1
        ? vars.map((v) => ({
            "@type": "Offer",
            url: `${canonicalUrl}?variant=${v.id}`,
            priceCurrency: "INR",
            price: Number(v.price).toFixed(2),
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@type": "Organization", name: "Octopus Perfumes" },
            shippingDetails: {
              "@type": "OfferShippingDetails",
              shippingRate: { "@type": "MonetaryAmount", value: "0.00", currency: "INR" },
              shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
              deliveryTime: {
                "@type": "ShippingDeliveryTime",
                handlingTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 2, unitCode: "DAY" },
                transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 5, unitCode: "DAY" },
              },
            },
          }))
        : {
            "@type": "Offer",
            url: canonicalUrl,
            priceCurrency: "INR",
            price: priceNum.toFixed(2),
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@type": "Organization", name: "Octopus Perfumes" },
            shippingDetails: {
              "@type": "OfferShippingDetails",
              shippingRate: { "@type": "MonetaryAmount", value: "0.00", currency: "INR" },
              shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
              deliveryTime: {
                "@type": "ShippingDeliveryTime",
                handlingTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 2, unitCode: "DAY" },
                transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 5, unitCode: "DAY" },
              },
            },
          };

    const productLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: titleBase,
      description: descBase,
      image: imgUrl,
      sku: String(firstVar.sku || handle).slice(0, 64),
      ...(firstVar.barcode ? { gtin: String(firstVar.barcode).trim() } : {}),
      brand: { "@type": "Brand", name: brand },
      offers: offersJson,
    };

    const breadcrumbLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: DOMAIN },
        { "@type": "ListItem", position: 2, name: "Perfumes", item: `${DOMAIN}/collections/perfumes` },
        { "@type": "ListItem", position: 3, name: titleBase, item: canonicalUrl },
      ],
    };

    const ldScripts = `<script type="application/ld+json">${JSON.stringify(productLd).replace(/</g, "\\u003c")}</script><script type="application/ld+json">${JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c")}</script>`;

    let html = template
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seoTitle)}</title>`)
      .replace(/<meta name="description" content="[^"]*"\/?>/i, `<meta name="description" content="${escapeHtml(seoDesc)}"/>`)
      .replace(/<link rel="canonical" href="[^"]*"\/?>/i, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}"/>`)
      .replace(/<meta property="og:title" content="[^"]*"\/?>/i, `<meta property="og:title" content="${escapeHtml(seoTitle)}"/>`)
      .replace(/<meta property="og:description" content="[^"]*"\/?>/i, `<meta property="og:description" content="${escapeHtml(seoDesc)}"/>`)
      .replace(/<meta property="og:url" content="[^"]*"\/?>/i, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}"/>`)
      .replace(/<meta property="og:image" content="[^"]*"\/?>/i, `<meta property="og:image" content="${escapeHtml(imgUrl)}"/>`)
      .replace(/<meta name="twitter:title" content="[^"]*"\/?>/i, `<meta name="twitter:title" content="${escapeHtml(seoTitle)}"/>`)
      .replace(/<meta name="twitter:description" content="[^"]*"\/?>/i, `<meta name="twitter:description" content="${escapeHtml(seoDesc)}"/>`)
      .replace(/<meta name="twitter:image" content="[^"]*"\/?>/i, `<meta name="twitter:image" content="${escapeHtml(imgUrl)}"/>`)
      .replace("</head>", `${ldScripts}</head>`);

    fs.writeFileSync(targetPath, html, "utf8");
    createdCount++;
  }

  console.log(`✅ Post-build static product shells: ${createdCount} created (${skippedExisting} full SSR skipped, ${createdCount + skippedExisting} total 200-OK product routes).`);
}

main();
