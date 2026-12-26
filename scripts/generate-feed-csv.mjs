import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const productsPath = path.join(rootDir, "lib", "data", "products.json");
const csvOutputPath = path.join(rootDir, "public", "feed.csv");
const xmlOutputPath = path.join(rootDir, "public", "feed.xml");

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

function extractVolume(variantTitle, productTitle) {
  if (variantTitle && variantTitle !== "Default Title") return variantTitle;
  const m = String(productTitle || "").match(/\b(\d+(?:\.\d+)?\s*(?:ml|g|oz|x\s*\d+\s*ml))\b/i);
  return m ? m[1].replace(/\s+/g, "").toLowerCase() : "";
}

function escapeCsvField(val) {
  if (val === null || val === undefined) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
  }
  return str;
}

function stripControlChars(str) {
  return String(str || "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
}

function escapeXml(val) {
  return stripControlChars(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapCdata(val) {
  return `<![CDATA[${stripControlChars(val).replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

function cleanDescription(html, fallbackTitle) {
  if (!html) {
    return `${fallbackTitle} 100% authentic luxury perfume with free pan-India express shipping.`;
  }
  let text = html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>|<\/div>|<\/li>|<\/tr>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/\s+/g, " ")
    .trim();

  // Strip competitor URLs and names
  text = text.replace(/https?:\/\/[^\s]+/gi, "");
  text = text.replace(/Perfume Network\s*India|Perfume\s*Palace|Friday\s*Charm|Belvish/gi, "Octopus Perfumes");

  if (text.length > 850) {
    text = text.substring(0, 847) + "...";
  }
  return text || `${fallbackTitle} 100% authentic luxury perfume with free pan-India express shipping.`;
}

function detectGender(title, tags) {
  const t = `${title} ${Array.isArray(tags) ? tags.join(" ") : ""}`.toLowerCase();
  if (/\bunisex\b|\bfor women and men\b|\bfor men and women\b/.test(t)) return "unisex";
  if (/\bfor women\b|\bwomen\b|\bfemme\b|\bpour femme\b|\bher\b|\bwoman\b/.test(t)) return "female";
  if (/\bfor men\b|\bmen\b|\bhomme\b|\bpour homme\b|\bhim\b|\bman\b/.test(t)) return "male";
  return "unisex";
}

function normalizeBrand(rawVendor, handle) {
  const vendor = (rawVendor || "").trim();

  if (vendor === "Octopus Perfumes by Harsh Beniwal" || HB_HANDLES.has(handle)) {
    return "Octopus Perfumes by Harsh Beniwal";
  }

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
  const isPerf = /^(Perfume|Perfume & Cologne|perf)$/i.test(pType);
  return isPerf && !isGiftCardOrBlotter;
}

async function main() {
  console.log("🚀 Generating full Google Merchant Center feed.csv and feed.xml for ALL perfumes...");
  const rawProducts = JSON.parse(fs.readFileSync(productsPath, "utf8"));
  console.log(`📦 Loaded ${rawProducts.length} total catalog products from products.json`);

  const perfumes = rawProducts.filter(isPerfume);
  console.log(`✨ Filtered to ${perfumes.length} valid perfume products`);

  const headers = [
    "id",
    "title",
    "description",
    "link",
    "image_link",
    "additional_image_link",
    "availability",
    "price",
    "sale_price",
    "brand",
    "gtin",
    "mpn",
    "identifier_exists",
    "condition",
    "google_product_category",
    "product_type",
    "shipping",
    "item_group_id",
    "size",
    "gender",
    "age_group",
  ];

  const rows = [headers.join(",")];
  const xmlItems = [];
  let totalRows = 0;

  for (const product of perfumes) {
    if (!product.title || !product.handle || !product.variants || product.variants.length === 0) {
      continue;
    }

    const brand = normalizeBrand(product.vendor, product.handle);
    const gender = detectGender(product.title, product.tags);
    const desc = cleanDescription(product.body_html, product.title);

    const allImages = (product.images || [])
      .map((img) => {
        const src = img.local_src || img.localPath || img.src || "";
        if (!src) return "";
        return src.startsWith("http") ? src : `${DOMAIN}${src.startsWith("/") ? "" : "/"}${src}`;
      })
      .filter((src) => Boolean(src) && !/\.svg$/i.test(src));

    const mainImage = allImages[0] || `${DOMAIN}/logo.png`;
    const additionalImageList = allImages.filter((src) => src !== mainImage).slice(0, 9);
    const additionalImagesCsv = additionalImageList.join(",");

    const variants = product.variants;
    const isMultiVariant = variants.length > 1;
    const baseProductUrl = HB_HANDLES.has(product.handle)
      ? `${DOMAIN}/harsh-beniwal/octopus/perfumes/${product.handle}`
      : product.handle === "rasasi-hawas-discovery-set"
        ? `${DOMAIN}/rasasi-hawas-discovery-set`
        : product.handle === "french-avenue-eau-de-brun"
          ? `${DOMAIN}/french-avenue-eau-de-brun`
          : `${DOMAIN}/products/${product.handle}`;

    for (const variant of variants) {
      const curPrice = Number(variant.price || 0);
      if (curPrice <= 0) continue; // Skip zero/invalid price

      const compPrice = Number(variant.compare_at_price || 0);
      const hasDiscount = compPrice > curPrice;

      const variantTitle = variant.title && variant.title !== "Default Title" ? variant.title : "";
      const fullTitle = variantTitle ? `${product.title} - ${variantTitle}` : product.title;

      const itemId = isMultiVariant ? `${product.id}_${variant.id}` : String(product.id);
      const variantUrl = isMultiVariant
        ? `${baseProductUrl}?variant=${variant.id}`
        : baseProductUrl;

      const availability = variant.available !== false ? "in_stock" : "out_of_stock";
      const priceStr = `${(hasDiscount ? compPrice : curPrice).toFixed(2)} INR`;
      const salePriceStr = hasDiscount ? `${curPrice.toFixed(2)} INR` : "";

      const gtin = variant.barcode ? String(variant.barcode).trim() : "";
      const realSku = variant.sku ? String(variant.sku).trim() : "";
      const identifierExists = gtin ? "yes" : "no";
      const volumeAttr = extractVolume(variantTitle, product.title);

      const row = [
        escapeCsvField(itemId),
        escapeCsvField(fullTitle),
        escapeCsvField(desc),
        escapeCsvField(variantUrl),
        escapeCsvField(mainImage),
        escapeCsvField(additionalImagesCsv),
        escapeCsvField(availability),
        escapeCsvField(priceStr),
        escapeCsvField(salePriceStr),
        escapeCsvField(brand),
        escapeCsvField(gtin),
        escapeCsvField(gtin ? realSku : ""),
        escapeCsvField(identifierExists),
        "new",
        "479",
        escapeCsvField("Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne"),
        escapeCsvField("IN::Standard:0.00 INR"),
        escapeCsvField(String(product.id)),
        escapeCsvField(volumeAttr),
        escapeCsvField(gender),
        "adult",
      ];
      rows.push(row.join(","));

      const xmlLines = [
        "    <item>",
        `      <g:id>${escapeXml(itemId)}</g:id>`,
        `      <g:title>${wrapCdata(fullTitle)}</g:title>`,
        `      <g:description>${wrapCdata(desc)}</g:description>`,
        `      <g:link>${escapeXml(variantUrl)}</g:link>`,
        `      <g:image_link>${escapeXml(mainImage)}</g:image_link>`,
        ...additionalImageList.map(
          (img) => `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`
        ),
        "      <g:condition>new</g:condition>",
        `      <g:availability>${availability}</g:availability>`,
        `      <g:price>${priceStr}</g:price>`,
        ...(hasDiscount ? [`      <g:sale_price>${salePriceStr}</g:sale_price>`] : []),
        `      <g:brand>${wrapCdata(brand)}</g:brand>`,
        "      <g:google_product_category>479</g:google_product_category>",
        "      <g:product_type><![CDATA[Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne]]></g:product_type>",
        ...(isMultiVariant ? [`      <g:item_group_id>${escapeXml(String(product.id))}</g:item_group_id>`] : []),
        ...(volumeAttr ? [`      <g:size>${wrapCdata(volumeAttr)}</g:size>`] : []),
        `      <g:gender>${gender}</g:gender>`,
        "      <g:age_group>adult</g:age_group>",
        `      <g:identifier_exists>${identifierExists}</g:identifier_exists>`,
        ...(gtin ? [`      <g:gtin>${escapeXml(gtin)}</g:gtin>`] : []),
        ...(gtin && realSku ? [`      <g:mpn>${escapeXml(realSku)}</g:mpn>`] : []),
        "      <g:shipping>",
        "        <g:country>IN</g:country>",
        "        <g:service>Standard</g:service>",
        "        <g:price>0.00 INR</g:price>",
        "      </g:shipping>",
        "    </item>",
      ];
      xmlItems.push(xmlLines.join("\n"));
      totalRows++;
    }
  }

  console.log(`Writing ${totalRows} perfume items to ${csvOutputPath} and ${xmlOutputPath}...`);
  fs.writeFileSync(csvOutputPath, rows.join("\n"), "utf8");

  const xmlHeader = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">',
    "  <channel>",
    "    <title>Octopus Perfumes India — Complete Product Feed</title>",
    `    <link>${DOMAIN}</link>`,
    "    <description>Factory-sealed authentic designer, Middle Eastern, niche, and Octopus Perfumes by Harsh Beniwal in India.</description>",
  ].join("\n");
  const xmlFooter = "\n  </channel>\n</rss>\n";

  const fd = fs.openSync(xmlOutputPath, "w");
  fs.writeSync(fd, xmlHeader + "\n", null, "utf8");
  for (let i = 0; i < xmlItems.length; i += 500) {
    const chunk = xmlItems.slice(i, i + 500).join("\n") + "\n";
    fs.writeSync(fd, chunk, null, "utf8");
  }
  fs.writeSync(fd, xmlFooter, null, "utf8");
  fs.closeSync(fd);

  const csvMb = (fs.statSync(csvOutputPath).size / (1024 * 1024)).toFixed(2);
  const xmlMb = (fs.statSync(xmlOutputPath).size / (1024 * 1024)).toFixed(2);
  console.log(`✅ Successfully generated public/feed.csv (${csvMb} MB) and public/feed.xml (${xmlMb} MB)!`);
  console.log(`📊 Total Items in Feeds: ${totalRows} (from ${perfumes.length} perfume products)`);
}

main().catch((err) => {
  console.error("❌ Feed generation failed:", err);
  process.exit(1);
});
