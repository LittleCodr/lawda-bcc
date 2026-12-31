const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const productsPath = path.join(rootDir, "lib", "data", "products.json");
const csvOutputPath = path.join(rootDir, "public", "feed.csv");
const xmlOutputPath = path.join(rootDir, "public", "feed.xml");

const DOMAIN = "https://buyoctopusperfume.in";

function hasVerifiedNotesText(p) {
  const sm = p.source_metadata || {};
  if (sm.notes_top || sm.notes_middle || sm.notes_base) return true;
  return /(?:top|heart|middle|base)\s*notes?\s*[:\-–]/i.test(String(p.body_html || ""));
}

function getBuildPriorityScore(p, classified) {
  let score = 0;
  if (classified.available) score += 100000;
  if (classified.isFlagship || HB_HANDLES.has(p.handle) || p.handle === "rasasi-hawas-discovery-set" || p.handle === "french-avenue-eau-de-brun") {
    score += 50000;
  }
  if (classified.isBestseller) score += 20000;
  if (hasVerifiedNotesText(p)) score += 5000;
  if (
    classified.brandTier === "middle-eastern" ||
    classified.brandTier === "designer" ||
    classified.brandTier === "niche"
  ) {
    score += 2000;
  }
  if (classified.image && !String(classified.image).includes("placeholder") && !String(classified.image).includes("/logo.png")) {
    score += 500;
  }
  score += Math.min(80, Math.max(0, Math.round(classified.discountPct || 0)));
  return score;
}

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

  text = text.replace(/https?:\/\/[^\s]+/gi, "");
  text = text.replace(/Perfume\s*Network(?:\s*India)?|Perfume\s*Palace|Friday\s*Charm|Belvish/gi, "Octopus Perfumes");

  if (text.length > 600) {
    text = text.substring(0, 597) + "...";
  }
  return text || `${fallbackTitle} 100% authentic luxury perfume with free pan-India express shipping.`;
}

// Keep in step with detectGender in lib/catalog.ts
const BOTH_GENDERS =
  /\b(?:men|man|him|homme)\b\s*(?:&|and|,|\/|\+)\s*(?:for\s+)?\b(?:women|woman|her|femme)\b|\b(?:women|woman|her|femme)\b\s*(?:&|and|,|\/|\+)\s*(?:for\s+)?\b(?:men|man|him|homme)\b/;

function detectGender(title, tags) {
  const t = `${title} ${Array.isArray(tags) ? tags.join(" ") : ""}`.toLowerCase();
  if (BOTH_GENDERS.test(String(title || "").toLowerCase()) || /\bunisex\b/.test(t)) return "unisex";
  if (/\bfor women\b|\bwomen\b|\bfemme\b|\bpour femme\b|\bher\b|\bwoman\b/.test(t)) return "female";
  if (/\bfor men\b|\bmen\b|\bhomme\b|\bpour homme\b|\bhim\b|\bman\b/.test(t)) return "male";
  return "unisex";
}

function normalizeBrand(rawVendor, handle) {
  const vendor = (rawVendor || "").trim();

  if (vendor === "Octopus Perfume" || HB_HANDLES.has(handle)) {
    return "Octopus Perfume";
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

function main() {
  console.log("🚀 Generating Google Merchant Center feed.csv/feed.xml & static artifacts for buyoctopusperfume.in...");
  const rawProducts = JSON.parse(fs.readFileSync(productsPath, "utf8"));
  console.log(`📦 Loaded ${rawProducts.length} total catalog products from products.json`);

  const perfumes = rawProducts.filter(isPerfume);
  console.log(`✨ Filtered to ${perfumes.length} valid perfume products`);

  // Deduplicate and compute build priority matching app/products/[slug]/page.tsx
  const seenPerfHandles = new Set();
  const scoredPerfumes = [];
  for (const p of perfumes) {
    if (!p.handle || seenPerfHandles.has(p.handle)) continue;
    const hasValidVariant = Array.isArray(p.variants) && p.variants.some((v) => Number(v.price || 0) > 0);
    if (!hasValidVariant) continue;
    seenPerfHandles.add(p.handle);
    const cls = classifyStaticProduct(p);
    scoredPerfumes.push({
      p,
      cls,
      score: getBuildPriorityScore(p, cls),
    });
  }

  const specialOrFlagship = scoredPerfumes.filter(
    ({ p }) =>
      HB_HANDLES.has(p.handle) ||
      p.handle === "rasasi-hawas-discovery-set" ||
      p.handle === "french-avenue-eau-de-brun"
  );
  const regularCandidates = scoredPerfumes
    .filter(
      ({ p }) =>
        !HB_HANDLES.has(p.handle) &&
        p.handle !== "rasasi-hawas-discovery-set" &&
        p.handle !== "french-avenue-eau-de-brun"
    )
    .sort((a, b) => b.score - a.score);

  // Feed & sitemap include ALL valid perfumes (every handle returns HTTP 200 via SSG or post-build static HTML)
  const feedEligibleEntries = [...specialOrFlagship, ...regularCandidates];
  const feedPerfumes = feedEligibleEntries.map((x) => x.p);
  const classMap = new Map(feedEligibleEntries.map((x) => [x.p.handle, x.cls]));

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
    "custom_label_0",
    "custom_label_1",
  ];

  const rows = [headers.join(",")];
  const xmlItems = [];
  let totalRows = 0;

  for (const product of feedPerfumes) {
    // Octopus EDPs are bought on buyoctopus.com; Merchant Center requires checkout on the submitted domain
    if (HB_HANDLES.has(product.handle)) continue;
    if (!product.title || !product.handle || !product.variants || product.variants.length === 0) {
      continue;
    }

    const brand = normalizeBrand(product.vendor, product.handle);
    const gender = detectGender(product.title, product.tags);
    const desc = cleanDescription(product.body_html, product.title);
    const cls = classMap.get(product.handle);
    const customLabel0 = cls
      ? cls.isFlagship
        ? "flagship"
        : cls.isBestseller
          ? "bestseller"
          : cls.brandTier.replace(/-/g, "_")
      : "perfume";
    const customLabel1 = cls
      ? cls.price <= 2000
        ? "under_2000"
        : cls.price <= 5000
          ? "2000_to_5000"
          : "above_5000"
      : "standard";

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
      if (curPrice <= 0) continue;

      const compPrice = Number(variant.compare_at_price || 0);
      const hasDiscount = compPrice > curPrice;

      const variantTitle = variant.title && variant.title !== "Default Title" ? variant.title : "";
      const squash = (t) => String(t).toLowerCase().replace(/[^a-z0-9.]/g, "");
      const fullTitle = (
        variantTitle && !squash(product.title).includes(squash(variantTitle))
          ? `${product.title} - ${variantTitle}`
          : product.title
      ).slice(0, 150);

      const itemId = isMultiVariant ? `${product.id}_${variant.id}` : String(product.id);
      const variantUrl = isMultiVariant
        ? `${baseProductUrl}?variant=${variant.id}`
        : baseProductUrl;

      const availability = variant.available === false ? "out_of_stock" : "in_stock";
      const priceStr = `${(hasDiscount ? compPrice : curPrice).toFixed(2)} INR`;
      const salePriceStr = hasDiscount ? `${curPrice.toFixed(2)} INR` : "";

      const gtin = variant.barcode ? String(variant.barcode).trim() : "";
      // Catalogue SKUs are shop codes, not manufacturer part numbers, so they are never sent as mpn.
      // identifier_exists is only sent when known: "yes" with a barcode, "no" for our own decants.
      const identifierExists = gtin ? "yes" : /\bdecant\b|\bsample\b/i.test(product.title) ? "no" : "";
      const productType = `Perfumes > ${cls ? cls.brandTier.replace(/-/g, " ") : "all"} > ${brand}`;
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
        "",
        escapeCsvField(identifierExists),
        "new",
        "479",
        escapeCsvField(productType),
        escapeCsvField("IN::Standard:0.00 INR"),
        escapeCsvField(String(product.id)),
        escapeCsvField(volumeAttr),
        escapeCsvField(gender),
        "adult",
        escapeCsvField(customLabel0),
        escapeCsvField(customLabel1),
      ];
      rows.push(row.join(","));

      const xmlLines = [
        "<item>",
        `<g:id>${escapeXml(itemId)}</g:id>`,
        `<g:title>${wrapCdata(fullTitle)}</g:title>`,
        `<g:description>${wrapCdata(desc)}</g:description>`,
        `<g:link>${escapeXml(variantUrl)}</g:link>`,
        `<g:image_link>${escapeXml(mainImage)}</g:image_link>`,
        ...additionalImageList.map(
          (img) => `<g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`
        ),
        "<g:condition>new</g:condition>",
        `<g:availability>${availability}</g:availability>`,
        `<g:price>${priceStr}</g:price>`,
        ...(hasDiscount ? [`<g:sale_price>${salePriceStr}</g:sale_price>`] : []),
        `<g:brand>${wrapCdata(brand)}</g:brand>`,
        "<g:google_product_category>479</g:google_product_category>",
        `<g:product_type>${wrapCdata(productType)}</g:product_type>`,
        ...(isMultiVariant ? [`<g:item_group_id>${escapeXml(String(product.id))}</g:item_group_id>`] : []),
        ...(volumeAttr ? [`<g:size>${wrapCdata(volumeAttr)}</g:size>`] : []),
        `<g:gender>${gender}</g:gender>`,
        "<g:age_group>adult</g:age_group>",
        ...(identifierExists ? [`<g:identifier_exists>${identifierExists}</g:identifier_exists>`] : []),
        ...(gtin ? [`<g:gtin>${escapeXml(gtin)}</g:gtin>`] : []),
        `<g:custom_label_0>${escapeXml(customLabel0)}</g:custom_label_0>`,
        `<g:custom_label_1>${escapeXml(customLabel1)}</g:custom_label_1>`,
        "<g:shipping><g:country>IN</g:country><g:service>Standard</g:service><g:price>0.00 INR</g:price></g:shipping>",
        "</item>",
      ];
      xmlItems.push(xmlLines.join("\n"));
      totalRows++;
    }
  }

  fs.mkdirSync(path.dirname(csvOutputPath), { recursive: true });
  fs.writeFileSync(csvOutputPath, rows.join("\n"), "utf8");

  const xmlHeader = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">',
    "<channel>",
    "<title>Octopus Perfumes India — Complete Product Feed</title>",
    `<link>${DOMAIN}</link>`,
    "<description>Factory-sealed authentic designer, Middle Eastern, niche, and Octopus Perfume in India.</description>",
  ].join("\n");
  const xmlFooter = "\n</channel>\n</rss>\n";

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
  console.log(`📊 Total Items in Feeds (strictly matching built 200-OK pages): ${totalRows} (from ${feedPerfumes.length} built perfumes)`);

  generateStaticSiteArtifacts(perfumes, feedPerfumes);
}

const ME_BRANDS_SET = new Set([
  "Lattafa", "Rasasi", "Armaf", "Afnan", "French Avenue", "Fragrance World", "Paris Corner",
  "Ahmed Al Maghribi", "Al Haramain", "Ajmal", "Swiss Arabian", "Khadlaj", "Zimaya",
  "Ibraheem al Qurashi", "RiiFFS", "Riffs", "Kayaan", "Rue Broca", "Nabeel", "orientica",
  "Orientica", "Emper", "Dumont Paris", "Reyane Tradition", "Flavia", "Just Jack",
  "My Perfumes", "Vurv", "Al Rehab", "Ministry Of Oud", "Nylaa By Rasasi", "Nylaa",
  "AL-Fakhr", "Amaran", "Al Alif", "Azha", "Alezz Oud", "Ard Al Khaleej", "Al Nuaim",
  "Al Hunaidi", "Mamlakat Al Oud", "Athoor Al Alam", "Al Qasr", "Al-Qissah", "Al Jawdah",
  "Al Fares", "Oud Kalakas", "Arabian Aroma", "Faisal Abdul Rehman", "Louis Cardin", "Shirley May",
]);

const NICHE_BRANDS_SET = new Set([
  "Creed", "Parfums de Marly", "Xerjoff", "Memo Paris", "Kilian", "Guerlain", "Mancera",
  "Montale", "Initio", "Nishane", "Byredo", "BDK Parfums", "Casamorati", "Ex Nihilo",
  "Maison Crivelli", "Maison Francis Kurkdjian", "Amouage", "Roja Parfums", "Clive Christian",
  "Diptyque", "Le Labo", "Frederic Malle", "Tiziana Terenzi", "Penhaligon's", "Jo Malone London",
  "Boadicea the Victorious", "M. Micallef", "D.S. & Durga", "Goldfield & Banks", "Imaginary Authors",
  "Unique'e Luxury", "V Canto", "Moresque", "Serge Lutens", "Bond No. 9", "Histoires de Parfums",
  "Kajal", "State of Mind", "Parfums de Nicolai", "Atelier des Ors", "Essential Parfums",
  "Ormonde Jayne", "Juliette Has A Gun", "Thameen", "Electimuss", "Floris London",
  "Laurent Mazzone", "Giardini Di Toscana", "Sospiro", "Vertus", "Stephane Humbert Lucas",
  "Profumum Roma", "Jovoy", "Escentric Molecules", "Alexandre J", "Liquides Imaginaires",
  "Nasomatto", "Orto Parisi", "Thomas Kosmala", "Rosendo Mateu", "Etat Libre d’Orange",
  "Franck Boclet", "Goutal Paris", "Eight&Bob", "Eze Perfume", "Eze", "Fragrance Du Bois",
  "Ramon Monegal",
]);

const BESTSELLER_RE =
  /overlord|paradox|rhapsody|your move|hawas|khamrah|club de nuit intense|9\s*pm|sauvage|bleu de chanel|ombre leather|good girl|eros|le male|acqua di gio|aventus|baccarat|oud wood|black orchid|libre|y eau de parfum|bad boy|light blue|dylan blue|cdnim|modest une|fattan|theoreme|liquid brun/i;

function slugifyBrand(name) {
  return String(name || "Octopus Perfumes")
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function classifyStaticProduct(p) {
  const brand = normalizeBrand(p.vendor, p.handle);
  const brandSlug = slugifyBrand(brand);
  const isFlagship = brand === "Octopus Perfume" || HB_HANDLES.has(p.handle);
  const brandTier = isFlagship
    ? "in-house"
    : brand === "Perfume Network India"
      ? "miniatures"
      : ME_BRANDS_SET.has(brand)
        ? "middle-eastern"
        : NICHE_BRANDS_SET.has(brand)
          ? "niche"
          : "designer";

  const tags = Array.isArray(p.tags) ? p.tags : [];
  const plainText = cleanDescription(p.body_html, p.title);
  const rawG = detectGender(p.title, tags);
  const gender = rawG === "female" ? "Women" : rawG === "male" ? "Men" : "Unisex";

  const isGiftSet = /\bgift\s*set\b|\bcoffret\b|\bdiscovery\s*set\b|\bset\b.*\bml\b/i.test(p.title || "");
  const isMiniatureTitle = /\bvial\b|\bsample\b|\bmini\b|\bminiature\b|\bdiscovery\b/i.test(p.title || "");

  let concentration = "Perfume";
  let concentrationShort = "Perfume";
  if (isGiftSet) {
    concentration = "Gift Set";
    concentrationShort = "Gift Set";
  } else {
    const hayC = `${p.title || ""} ${plainText.slice(0, 300)}`.toLowerCase();
    if (/\bextrait de parfum\b|\bextrait\b/.test(hayC)) {
      concentration = "Extrait de Parfum";
      concentrationShort = "Extrait";
    } else if (/\beau de parfum\b|\bedp\b|\beu de parfum\b/.test(hayC)) {
      concentration = "Eau de Parfum";
      concentrationShort = "EDP";
    } else if (/\beau de toilette\b|\bedt\b/.test(hayC)) {
      concentration = "Eau de Toilette";
      concentrationShort = "EDT";
    } else if (/\beau de cologne\b|\bedc\b|\bcologne\b/.test(hayC)) {
      concentration = "Eau de Cologne";
      concentrationShort = "EDC";
    } else if (/\battar\b|\boil\b|\bperfume oil\b/.test(hayC)) {
      concentration = "Attar / Oil";
      concentrationShort = "Perfume Oil";
    } else if (/\bbody mist\b|\bmist\b/.test(hayC)) {
      concentration = "Body Mist";
      concentrationShort = "Mist";
    } else if (/\bparfum\b|\belixir\b|\babsolu\b|\ble parfum\b/.test(hayC)) {
      concentration = "Parfum";
      concentrationShort = "Parfum";
    }
  }

  const variants = Array.isArray(p.variants) ? p.variants : [];
  const variantMls = [];
  const rawLabels = [];
  for (const v of variants) {
    const tClean = (v.title || "").trim();
    const oClean = (v.option1 || "").trim();
    const pref = tClean && tClean.toLowerCase() !== "default title" ? tClean : oClean && oClean.toLowerCase() !== "default title" ? oClean : "";
    if (pref) rawLabels.push(pref);
    const m = `${tClean} ${oClean}`.match(/(\d+(?:\.\d+)?)\s*ml/i);
    if (m) variantMls.push(parseFloat(m[1]));
  }
  const titleMatch = (p.title || "").match(/(\d+(?:\.\d+)?)\s*ml/i);
  if (titleMatch) variantMls.push(parseFloat(titleMatch[1]));

  const minMl = variantMls.length ? Math.min(...variantMls) : null;
  const maxMl = variantMls.length ? Math.max(...variantMls) : null;
  const sbSet = new Set();
  for (const ml of variantMls) {
    if (ml < 30) sbSet.add("Miniature (<30ml)");
    else if (ml >= 28 && ml <= 35) sbSet.add("30ml");
    else if (ml >= 45 && ml <= 65) sbSet.add("50ml");
    else if (ml >= 70 && ml <= 90) sbSet.add("75ml");
    else if (ml >= 95 && ml <= 110) sbSet.add("100ml");
    else if (ml >= 115) sbSet.add("125ml+");
  }
  if (isGiftSet) sbSet.add("Gift Set");
  const isMiniature = isMiniatureTitle || (minMl !== null && minMl < 30 && !isGiftSet) || /\bvial\b|\bsample\b|\bmini\b/i.test(p.title || "");
  if (isMiniature) sbSet.add("Miniature (<30ml)");

  let primarySize = "Standard";
  if (isGiftSet) primarySize = "Gift Set";
  else if (isMiniatureTitle && !titleMatch) primarySize = minMl ? `${minMl}ml` : "Discovery Vial";
  else if (rawLabels[0] && /\d+\s*ml/i.test(rawLabels[0])) primarySize = rawLabels[0];
  else if (titleMatch) primarySize = `${titleMatch[1]}ml`;
  else if (maxMl) primarySize = `${maxMl}ml`;

  const hayF = `${p.title || ""} ${plainText}`.toLowerCase();
  const families = [];
  if (/\boud\b|\bamber\b|\bresin\b|\bincense\b|\blabdanum\b|\bbenzoin\b|\boriental\b/.test(hayF)) families.push("Amber & Oud");
  if (/\bwood\b|\bsandalwood\b|\bcedar\b|\bvetiver\b|\bpatchouli\b|\boakmoss\b|\bwoody\b/.test(hayF)) families.push("Woody");
  if (/\bfloral\b|\brose\b|\bjasmine\b|\bneroli\b|\btuberose\b|\blavender\b|\biris\b|\bpeony\b|\blily\b|\bylang\b/.test(hayF)) families.push("Floral");
  if (/\bcitrus\b|\bbergamot\b|\blemon\b|\bmandarin\b|\borange\b|\bgrapefruit\b|\blime\b|\bfresh\b|\byuzu\b/.test(hayF)) families.push("Citrus & Fresh");
  if (/\bspic(?:y|e)\b|\bpepper\b|\bcinnamon\b|\bcardamom\b|\bnutmeg\b|\bsaffron\b|\bginger\b|\baromatic\b/.test(hayF)) families.push("Spicy & Aromatic");
  if (/\bvanilla\b|\bgourmand\b|\bcaramel\b|\bpraline\b|\bhoney\b|\btonka\b|\bcacao\b|\bpistachio\b|\bcoffee\b|\bcoconut\b/.test(hayF)) families.push("Gourmand & Vanilla");
  if (/\bleather\b|\bsmoke\b|\bsmoky\b|\btobacco\b|\bsuede\b|\bbirch\b/.test(hayF)) families.push("Leather & Smoky");
  if (/\baquatic\b|\bmarine\b|\bsea salt\b|\bocean\b|\bwater\b|\bice\b|\bblue\b/.test(hayF)) families.push("Aquatic & Marine");
  if (/\bmusk\b|\bambroxan\b|\bcashmeran\b/.test(hayF)) families.push("Musk");
  if (families.length === 0) families.push("Aromatic Signature");

  const seasons = new Set();
  const occasions = new Set();
  const hasWarm = families.includes("Amber & Oud") || families.includes("Leather & Smoky") || families.includes("Gourmand & Vanilla") || concentration === "Extrait de Parfum" || concentration === "Parfum";
  const hasFresh = families.includes("Citrus & Fresh") || families.includes("Aquatic & Marine") || concentration === "Eau de Toilette" || concentration === "Eau de Cologne";
  if (hasWarm) {
    seasons.add("Winter");
    occasions.add("Evening & Date Night");
    occasions.add("Wedding & Festive");
    occasions.add("Party & Clubbing");
  }
  if (hasFresh) {
    seasons.add("Summer");
    occasions.add("Daily & Office");
  }
  if (families.includes("Floral") || families.includes("Woody") || families.includes("Musk")) {
    seasons.add("Monsoon & Spring");
    occasions.add("Daily & Office");
    occasions.add("Evening & Date Night");
  }
  if (isGiftSet) occasions.add("Gifting");
  if (!seasons.size || (hasWarm && hasFresh)) seasons.add("All-Season");
  if (!occasions.size) occasions.add("Daily & Office");

  const firstVar = variants.find((v) => v.available !== false) || variants[0] || {};
  const price = Math.round(Number(firstVar.price || 0));
  const compRaw = Number(firstVar.compare_at_price || 0);
  const compareAtPrice = compRaw > price ? Math.round(compRaw) : 0;
  const discountPct = compareAtPrice > price ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100) : 0;
  const available = variants.some((v) => v.available !== false && Number(v.price || 0) > 0);
  const isBestseller = isFlagship || BESTSELLER_RE.test(p.title || "") || discountPct >= 30;
  const createdAt = String(p.created_at || p.published_at || "2026-01-01").slice(0, 10);
  const isNewArrival = createdAt >= "2026-10-01";

  const imgs = Array.isArray(p.images) ? p.images : [];
  const getImgSrc = (img) => (img ? img.local_src || img.localPath || img.src || "/placeholder.svg" : "/placeholder.svg");
  // Same choice as catalog.ts, so a card keeps its photo when a filter swaps in this data
  const isType = (type) => (img) => img.type === type || new RegExp(`_${type}\\.`, "i").test(getImgSrc(img));
  const bottle = imgs.find(isType("bottle"));
  const image = getImgSrc(bottle || imgs[0]);
  const second = imgs.find((img) => getImgSrc(img) !== image && img.type !== "certificate");
  const secondaryImg = bottle ? imgs.find(isType("hero")) || second : imgs[1]?.type === "certificate" ? second : imgs[1];
  const secondaryImage = secondaryImg ? getImgSrc(secondaryImg) : "";

  const compactVariants = variants
    .filter((v) => Number(v.price || 0) > 0)
    .slice(0, 8)
    .map((v) => [
      String(v.id || p.id),
      String(v.title || primarySize),
      Math.round(Number(v.price || price)),
      Number(v.compare_at_price || 0) > Number(v.price || 0) ? Math.round(Number(v.compare_at_price)) : 0,
      v.available !== false ? 1 : 0,
    ]);

  return {
    id: String(p.id),
    h: p.handle,
    t: p.title,
    b: brand,
    bs: brandSlug,
    brandTier,
    gender,
    concentration,
    concentrationShort,
    s: primarySize,
    sizeBuckets: Array.from(sbSet),
    families: families.slice(0, 4),
    occasions: Array.from(occasions),
    seasons: Array.from(seasons),
    price,
    compareAtPrice,
    discountPct,
    available,
    isFlagship,
    isBestseller,
    isNewArrival,
    isGiftSet,
    isMiniature,
    image,
    secondaryImage,
    createdAt,
    variants: compactVariants,
  };
}

function generateStaticSiteArtifacts(perfumes, sitemapPerfumes) {
  // 1. public/CNAME for GitHub Pages custom domain
  fs.writeFileSync(path.join(rootDir, "public", "CNAME"), "buyoctopusperfume.in\n", "utf8");

  // 2. Static sharded public/sitemap_perfumes.xml + public/sitemap_perfumes_1..N.xml (ONLY built 200-OK URLs)
  const uniqueProducts = [];
  const seenHandles = new Set();
  for (const p of perfumes) {
    if (!p.handle || seenHandles.has(p.handle)) continue;
    const hasValidVariant = Array.isArray(p.variants) && p.variants.some((v) => Number(v.price || 0) > 0);
    if (!hasValidVariant) continue;
    seenHandles.add(p.handle);
    uniqueProducts.push(p);
  }

  const PER_PAGE = 5000;
  const totalPages = Math.max(1, Math.ceil(sitemapPerfumes.length / PER_PAGE));
  const nowStr = new Date().toISOString().split("T")[0];
  // Remove stale higher shard files from previous runs if count shrank
  for (const oldFile of fs.readdirSync(path.join(rootDir, "public"))) {
    const m = oldFile.match(/^sitemap_perfumes_(\d+)\.xml$/);
    if (m && Number(m[1]) > totalPages) {
      fs.unlinkSync(path.join(rootDir, "public", oldFile));
    }
  }
  const indexUrls = [];
  for (let i = 1; i <= totalPages; i++) {
    const start = (i - 1) * PER_PAGE;
    const slice = sitemapPerfumes.slice(start, start + PER_PAGE);
    const urlsXml = slice.map((p) => {
      const canonicalPath = HB_HANDLES.has(p.handle)
        ? `/harsh-beniwal/octopus/perfumes/${p.handle}`
        : p.handle === "rasasi-hawas-discovery-set"
          ? "/rasasi-hawas-discovery-set"
          : p.handle === "french-avenue-eau-de-brun"
            ? "/french-avenue-eau-de-brun"
            : `/products/${p.handle}`;
      const lastMod = (p.updated_at || p.created_at || "2026-12-01").slice(0, 10);
      return `  <url>\n    <loc>${DOMAIN}${escapeXml(canonicalPath)}</loc>\n    <lastmod>${escapeXml(lastMod)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${HB_HANDLES.has(p.handle) ? "0.95" : "0.85"}</priority>\n  </url>`;
    });
    fs.writeFileSync(
      path.join(rootDir, "public", `sitemap_perfumes_${i}.xml`),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml.join("\n")}\n</urlset>`,
      "utf8"
    );
    indexUrls.push(
      `  <sitemap>\n    <loc>${DOMAIN}/sitemap_perfumes_${i}.xml</loc>\n    <lastmod>${nowStr}</lastmod>\n  </sitemap>`
    );
  }
  const sitemapPerfumeIndexXml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexUrls.join("\n")}\n</sitemapindex>`;
  fs.writeFileSync(
    path.join(rootDir, "public", "sitemap_perfumes.xml"),
    sitemapPerfumeIndexXml,
    "utf8"
  );
  fs.writeFileSync(
    path.join(rootDir, "public", "sitemap-perfumes.xml"),
    sitemapPerfumeIndexXml,
    "utf8"
  );

  // 3. Static public/data/catalog-index.json (compact lookup-table format)
  const classified = uniqueProducts
    .map(classifyStaticProduct)
    .filter((x) => x.price > 0)
    .sort((a, b) => {
      if (a.available !== b.available) return a.available ? -1 : 1;
      if (a.isFlagship !== b.isFlagship) return a.isFlagship ? -1 : 1;
      if (a.isBestseller !== b.isBestseller) return a.isBestseller ? -1 : 1;
      return b.discountPct - a.discountPct;
    });

  const dictIdx = (arr, val) => {
    let i = arr.indexOf(val);
    if (i === -1) {
      i = arr.length;
      arr.push(val);
    }
    return i;
  };
  const dicts = { bt: [], g: [], c: [], cs: [], sb: [], f: [], oc: [], se: [] };
  const items = classified.map((x) => {
    const flags =
      (x.available ? 1 : 0) |
      (x.isFlagship ? 2 : 0) |
      (x.isBestseller ? 4 : 0) |
      (x.isNewArrival ? 8 : 0) |
      (x.isGiftSet ? 16 : 0) |
      (x.isMiniature ? 32 : 0);
    return [
      x.id,
      x.h,
      x.t,
      x.b,
      x.bs,
      dictIdx(dicts.bt, x.brandTier),
      dictIdx(dicts.g, x.gender),
      dictIdx(dicts.c, x.concentration),
      dictIdx(dicts.cs, x.concentrationShort),
      x.s,
      x.sizeBuckets.map((v) => dictIdx(dicts.sb, v)),
      x.families.map((v) => dictIdx(dicts.f, v)),
      x.occasions.map((v) => dictIdx(dicts.oc, v)),
      x.seasons.map((v) => dictIdx(dicts.se, v)),
      x.price,
      x.compareAtPrice,
      x.discountPct,
      flags,
      x.image,
      x.secondaryImage,
      x.createdAt,
      x.variants,
    ];
  });

function hashHandleShard(handle) {
  let h = 2166136261;
  const s = String(handle || "").toLowerCase();
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 128;
}

function sanitizeFullHtml(html) {
  if (!html) return "";
  let out = String(html)
    .replace(/<meta[^>]*>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(
      /<a\b[^>]*href=["']https?:\/\/(?:www\.)?(?:perfumenetwork\.in|perfumepalace\.in|belvish\.com|fridaycharm\.com)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi,
      "<span>$1</span>"
    )
    .replace(/Perfume\s*Network(?:\s*India)?|Perfume\s*Palace|Friday\s*Charm|Belvish/gi, "Octopus Perfumes");
  out = out.replace(/<p[^>]*>\s*<strong>Please Note:<\/strong>[\s\S]*?<\/p>/gi, "");
  return out.trim();
}

function parseNotesArr(raw) {
  const cleaned = String(raw || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ")
    .replace(/[\[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];
  return Array.from(
    new Set(
      cleaned
        .split(/,|•|\band\b|\|/i)
        .map((s) => s.replace(/^[\s\-:;]+|[\s\-:;.]+$/g, "").trim())
        .filter((s) => s.length >= 2 && s.length <= 42)
    )
  ).slice(0, 10);
}

/** "Grapefruit Middle Notes: Lavender" inside the top notes means everything after it is a middle note. */
function untangleNotes(notes) {
  if (!notes) return notes;
  const out = { top: [], heart: [], base: [] };
  for (const start of ["top", "heart", "base"]) {
    let level = start;
    for (const item of notes[start] || []) {
      item.split(/\s*(top|heart|middle|base)\s*notes?\s*:\s*/i).forEach((part, i) => {
        if (i % 2) level = part.toLowerCase() === "middle" ? "heart" : part.toLowerCase();
        else if (part.trim() && !out[level].includes(part.trim())) out[level].push(part.trim());
      });
    }
  }
  return out;
}

function extractNotesFull(html, sourceMeta, provenanceRec) {
  const top = [];
  const heart = [];
  const base = [];
  if (html) {
    const tableRe =
      /<h[1-6][^>]*>[\s\S]*?(Top|Middle|Heart|Base)\s*notes?[\s\S]*?<\/h[1-6]>[\s\S]{0,400}?<td[^>]*>([\s\S]*?)<\/td>/gi;
    let m;
    while ((m = tableRe.exec(html)) !== null) {
      const b = m[1].toLowerCase();
      const arr = parseNotesArr(m[2]);
      if (b === "top") top.push(...arr);
      else if (b === "middle" || b === "heart") heart.push(...arr);
      else if (b === "base") base.push(...arr);
    }
    const plainLines = String(html).replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|tr)>/gi, "\n").replace(/<[^>]+>/g, " ")
      // Suppliers often put all three labels on one line; same split as extractNotesFromHtml in catalog.ts
      .replace(/\s*\b(top|head|opening|heart|middle|base|dry\s*down)\s*notes?\s*:/gi, "\n$1 notes:")
      .split(/\n+/);
    for (const line of plainLines) {
      const l = line.trim();
      const mt = l.match(/^(?:top|head|opening)\s*notes?\s*[:\-–]\s*(.+)$/i);
      if (mt && !top.length) top.push(...parseNotesArr(mt[1]));
      const mh = l.match(/^(?:heart|middle)\s*notes?\s*[:\-–]\s*(.+)$/i);
      if (mh && !heart.length) heart.push(...parseNotesArr(mh[1]));
      const mb = l.match(/^(?:base|dry\s*down)\s*notes?\s*[:\-–]\s*(.+)$/i);
      if (mb && !base.length) base.push(...parseNotesArr(mb[1]));
    }
  }
  if (top.length || heart.length || base.length) {
    return {
      top: Array.from(new Set(top)).slice(0, 10),
      heart: Array.from(new Set(heart)).slice(0, 10),
      base: Array.from(new Set(base)).slice(0, 10),
    };
  }
  if (sourceMeta && (sourceMeta.notes_top || sourceMeta.notes_middle || sourceMeta.notes_base)) {
    return {
      top: parseNotesArr(sourceMeta.notes_top),
      heart: parseNotesArr(sourceMeta.notes_middle),
      base: parseNotesArr(sourceMeta.notes_base),
    };
  }
  if (provenanceRec && provenanceRec.notes) return provenanceRec.notes;
  return null;
}

  const catalogOutPath = path.join(rootDir, "public", "data", "catalog-index.json");
  fs.mkdirSync(path.dirname(catalogOutPath), { recursive: true });
  fs.writeFileSync(catalogOutPath, JSON.stringify({ dicts, items }), "utf8");

  // 4. Sharded full product details (/data/pd/<0..127>.json) for ALL 16,483 products
  let provenance = {};
  const provPath = path.join(rootDir, "lib", "data", "enrichment_provenance.json");
  if (fs.existsSync(provPath)) {
    try { provenance = JSON.parse(fs.readFileSync(provPath, "utf8")); } catch {}
  }

  const pdDir = path.join(rootDir, "public", "data", "pd");
  fs.mkdirSync(pdDir, { recursive: true });
  const shards = Array.from({ length: 128 }, () => ({}));

  for (const p of uniqueProducts) {
    const h = p.handle;
    const brand = normalizeBrand(p.vendor, h);
    const cleanHtml = sanitizeFullHtml(p.body_html);
    const plainDesc = cleanDescription(p.body_html, p.title);
    const rawImages = Array.isArray(p.images) ? p.images : [];
    const images = rawImages.map((im, idx) => {
      const viewLabel =
        im.type === "box" ? "packaging box view" :
        im.type === "lifestyle" ? "lifestyle bottle view" :
        im.type === "mood" ? "fragrance mood view" :
        idx === 0 ? "bottle front view" : `gallery view ${idx + 1}`;
      const defaultAlt = `${p.title}${p.title.toLowerCase().includes(brand.toLowerCase()) ? "" : ` by ${brand}`} ${viewLabel}`.trim();
      return {
        id: im.id,
        src: im.local_src || im.localPath || im.src || "/placeholder.svg",
        alt: (im.alt || defaultAlt).trim(),
        ...(im.type ? { type: im.type } : {}),
      };
    });
    const fullText = String(p.body_html || "").replace(/<[^>]+>/g, "\n");
    const originM = fullText.match(/Country of Origin\s*:\s*([^\n\r]+)/i);
    const importerM = fullText.match(/Imported By\s*:\s*([^\n\r]+)/i);
    const manufacturerM = fullText.match(/Manufactured By\s*:\s*([^\n\r]+)/i);
    const marketedM = fullText.match(/Marketed By\s*:\s*([^\n\r]+)/i);
    const notes = untangleNotes(extractNotesFull(p.body_html, p.source_metadata, provenance[h]));
    const rawVars = Array.isArray(p.variants) ? p.variants : [];
    const variants = rawVars.map((v, idx) => {
      const priceNum = Number(v.price) || 0;
      const compNum = v.compare_at_price ? Number(v.compare_at_price) : null;
      return {
        id: String(v.id ?? `${p.id}-${idx}`),
        title: (v.title || v.option1 || "100ml").trim(),
        option1: v.option1 ?? null,
        price: priceNum,
        compareAtPrice: compNum && compNum > priceNum ? compNum : null,
        available: v.available !== false,
        sku: v.sku ? String(v.sku).trim() || null : null,
        barcode: v.barcode ? String(v.barcode).trim() || null : null,
        ...(v.featured_image?.src ? { featuredImage: v.featured_image.src } : {}),
      };
    });

    const shardIdx = hashHandleShard(h);
    shards[shardIdx][h] = {
      rv: (p.vendor || "").trim(),
      pt: (p.product_type || "").trim(),
      tg: Array.isArray(p.tags) ? p.tags.slice(0, 12) : [],
      im: images,
      ch: cleanHtml,
      pd: plainDesc,
      nt: notes,
      or: originM ? originM[1].trim() : undefined,
      ip: importerM ? importerM[1].trim() : undefined,
      mf: manufacturerM ? manufacturerM[1].trim() : undefined,
      mk: marketedM ? marketedM[1].trim() : undefined,
      vr: variants,
    };
  }

  let totalPdBytes = 0;
  for (let i = 0; i < 128; i++) {
    const p = path.join(pdDir, `${i}.json`);
    const body = JSON.stringify(shards[i]);
    fs.writeFileSync(p, body, "utf8");
    totalPdBytes += body.length;
  }

  const idxMb = (fs.statSync(catalogOutPath).size / (1024 * 1024)).toFixed(2);
  const pdMb = (totalPdBytes / (1024 * 1024)).toFixed(2);
  console.log(`✅ Generated public/CNAME, ${totalPages} static perfume sitemaps, public/data/catalog-index.json (${idxMb} MB raw), and 128 product detail shards (${pdMb} MB raw, ${items.length} products)!`);
}

main();
