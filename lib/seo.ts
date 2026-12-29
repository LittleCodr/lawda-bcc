import type { BrandInfo } from "./brands";
import type { EnrichedProduct, ProductSummary } from "./catalog-types";
import { formatPriceINR } from "./catalog-types";
import {
  BRAND_NAME,
  COMPANY_CIN,
  COMPANY_GSTIN,
  LEGAL_ENTITY_NAME,
  SITE_EMAILS,
  SITE_ORIGIN,
  STATIC_PRODUCT_BUILD_LIMIT,
} from "./site-config";

export const CANONICAL_ORIGIN = SITE_ORIGIN;
export { STATIC_PRODUCT_BUILD_LIMIT };

export const HARSH_BENIWAL_HANDLES = new Set([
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

export function toCanonicalUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return CANONICAL_ORIGIN;
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl
      .replace(/^http:\/\//i, "https://")
      .replace(/^https:\/\/(?:www\.)?octopusperfume\.in/i, CANONICAL_ORIGIN)
      .replace(/^https:\/\/(?:www\.)?octopusperfumes\.in/i, CANONICAL_ORIGIN)
      .replace(/^https:\/\/(?:www\.)?buyoctopusperfume\.in/i, CANONICAL_ORIGIN);
  }
  const clean = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return clean === "/" ? CANONICAL_ORIGIN : `${CANONICAL_ORIGIN}${clean}`;
}

export function toAbsoluteAssetUrl(src?: string | null): string {
  if (!src) return `${CANONICAL_ORIGIN}/logo.png`;
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  return `${CANONICAL_ORIGIN}${src.startsWith("/") ? src : `/${src}`}`;
}

export function getCanonicalProductPath(handle: string): string {
  if (HARSH_BENIWAL_HANDLES.has(handle)) {
    return `/harsh-beniwal/octopus/perfumes/${handle}`;
  }
  if (handle === "rasasi-hawas-discovery-set") {
    return "/rasasi-hawas-discovery-set";
  }
  if (handle === "french-avenue-eau-de-brun") {
    return "/french-avenue-eau-de-brun";
  }
  return `/products/${handle}`;
}

export function getCanonicalProductUrl(handle: string, variantId?: string): string {
  const base = `${CANONICAL_ORIGIN}${getCanonicalProductPath(handle)}`;
  return variantId ? `${base}?variant=${encodeURIComponent(variantId)}` : base;
}

export function normalizeBrandSlug(slug: string): string {
  const clean = slug.toLowerCase().trim();
  const aliases: Record<string, string> = {
    bvlagri: "bvlgari",
    eze: "eze-perfume",
    "dolce-gabbana": "dolce-and-gabbana",
    "tiffany-co": "tiffany-and-co",
    "pardevo-1": "pardevo",
    "chanel-2": "chanel",
    "salvatore-ferragamo-1": "salvatore-ferragamo",
  };
  return aliases[clean] || clean;
}

export function getCanonicalBrandPath(slug: string): string {
  const normalized = normalizeBrandSlug(slug);
  if (
    normalized === "octopus-perfumes-by-harsh-beniwal" ||
    normalized === "octopus-perfume"
  ) {
    return "/harsh-beniwal/octopus/perfumes";
  }
  return `/brands/${normalized}`;
}

export const COLLECTION_CONSOLIDATION_REDIRECTS: Record<string, string> = {
  "harsh-beniwal": "/harsh-beniwal/octopus/perfumes",
  "octopus-perfumes": "/harsh-beniwal/octopus/perfumes",
  "best-sellers": "/collections/bestsellers",
  "the-bestsellers-of-all-time": "/collections/bestsellers",
  "men-collection": "/collections/men",
  "best-for-men": "/collections/men",
  "women-collection": "/collections/women",
  "the-best-for-women": "/collections/women",
  "the-best-perfumes-for-women": "/collections/women",
  "aroma-of-middle-east": "/collections/middle-eastern-perfumes",
  "the-best-of-middle-east": "/collections/middle-eastern-perfumes",
  designer: "/collections/designer-perfumes",
  niche: "/collections/niche-perfumes",
  "niche-houses": "/collections/niche-perfumes",
  discover: "/collections/new-arrivals",
  minis: "/collections/miniatures",
  disovery: "/collections/miniatures",
  "sampling-set": "/collections/discovery-sets",
  "travel-sizes": "/collections/travel",
  fresh: "/collections/citrus-fresh",
  "summer-essentials": "/collections/summer",
  "under-1000": "/collections/under-999",
  "luxury-experience": "/collections/luxury-perfumes",
  "the-rasasi-hawas-collection": "/collections/rasasi-hawas-collection",
  bvlagri: "/brands/bvlgari",
  "salvatore-ferragamo-1": "/brands/salvatore-ferragamo",
  "pardevo-1": "/brands/pardevo",
  "chanel-2": "/brands/chanel",
  "tiffany-co": "/brands/tiffany-and-co",
  "dolce-gabbana": "/brands/dolce-and-gabbana",
  "perfume-network-india": "/collections/miniatures",
};

export const BRAND_INDEXATION_MIN_PRODUCTS = 2;

export function isIndexableProduct(p: Pick<EnrichedProduct, "isPerfume" | "price" | "title" | "handle">): boolean {
  return Boolean(p.isPerfume && p.price > 0 && p.title?.trim() && p.handle?.trim());
}

/**
 * Deterministic SEO priority rank used identically by generateStaticParams(),
 * sitemaps, and Merchant Center feed so 100% of indexed & Shopping URLs return HTTP 200.
 */
export function getProductStaticPriorityScore(
  p: Pick<EnrichedProduct, "available" | "isBestseller" | "isFlagship" | "discountPct" | "brandTier" | "notes" | "images">
): number {
  let score = 0;
  if (p.available) score += 100000;
  if (p.isFlagship) score += 50000;
  if (p.isBestseller) score += 20000;
  if (p.notes && (p.notes.top?.length || p.notes.heart?.length || p.notes.base?.length)) score += 5000;
  if (p.brandTier === "middle-eastern" || p.brandTier === "designer" || p.brandTier === "niche") score += 2000;
  if (p.images && p.images.length > 0 && !String(p.images[0]?.src || "").includes("placeholder")) score += 500;
  score += Math.min(80, Math.max(0, Math.round(p.discountPct || 0)));
  return score;
}

export function selectStaticBuiltProducts<
  T extends Pick<
    EnrichedProduct,
    "handle" | "available" | "isBestseller" | "isFlagship" | "discountPct" | "brandTier" | "notes" | "images"
  >,
>(products: T[], limit = STATIC_PRODUCT_BUILD_LIMIT): T[] {
  return [...products]
    .sort((a, b) => getProductStaticPriorityScore(b) - getProductStaticPriorityScore(a))
    .slice(0, limit);
}

export function isIndexableBrand(brand: { slug: string; count: number }): boolean {
  const norm = normalizeBrandSlug(brand.slug);
  if (
    norm === "octopus-perfumes-by-harsh-beniwal" ||
    norm === "octopus-perfume"
  ) {
    return false;
  }
  if (norm === "perfume-network-india" || norm === "buy-1-get-1-free") return false;
  return brand.count >= BRAND_INDEXATION_MIN_PRODUCTS;
}

const NON_PERFUME_LEGACY_COLLECTION_PATTERN =
  /mangalsutra|rakhi|kada|bracelet|necklace|ring|anklet|earring|jewel|thankyou|frontpage|reserved10|deo500|extra1000|fragrance10|engrave|groom-1|nourish|cleanse|promo-collection|buy-3-get-1-free|free-gift|favorites|specials?$/i;

export function isLegacyNonIndexableCollection(slug: string): boolean {
  return NON_PERFUME_LEGACY_COLLECTION_PATTERN.test(slug);
}

export const STANDARD_SHIPPING_DETAILS = {
  "@type": "OfferShippingDetails",
  shippingRate: {
    "@type": "MonetaryAmount",
    value: "0.00",
    currency: "INR",
  },
  shippingDestination: {
    "@type": "DefinedRegion",
    addressCountry: "IN",
  },
  deliveryTime: {
    "@type": "ShippingDeliveryTime",
    handlingTime: {
      "@type": "QuantitativeValue",
      minValue: 1,
      maxValue: 2,
      unitCode: "DAY",
    },
    transitTime: {
      "@type": "QuantitativeValue",
      minValue: 2,
      maxValue: 5,
      unitCode: "DAY",
    },
  },
};

export const STANDARD_RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "IN",
  returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
};

const HARSH_BENIWAL_PRODUCT_COPY: Record<
  string,
  {
    seoTitle: string;
    seoDescription: string;
    alternateNames: string[];
    keywords: string[];
  }
> = {
  somersault: {
    seoTitle: "Buy Octopus Somersault (Summer Salt) EDP 50ml in India | Octopus Perfumes",
    seoDescription:
      "Shop original Octopus Somersault (often searched as Octopus Summer Salt) Eau de Parfum 50ml by Octopus Perfume at ₹1,899. Bright citron, Tunisian neroli, ginger & amber ambroxan with 25%+ French oils and free pan-India shipping.",
    alternateNames: [
      "Octopus Somersault",
      "Octopus Somersault Perfume",
      "Octopus Summer Salt",
      "Octopus Summer Salt Perfume",
      "Octopus Summersalt",
      "Summer Salt by Octopus",
    ],
    keywords: [
      "octopus somersault",
      "octopus somersault perfume",
      "octopus summersalt",
      "octopus summer salt perfume",
      "summer salt by octopus",
      "octopus perfume somersault",
    ],
  },
  overlord: {
    seoTitle: "Buy Octopus Overlord EDP 50ml by Octopus Perfume in India | Octopus Perfumes",
    seoDescription:
      "Buy original Octopus Overlord 50ml Eau de Parfum by Octopus Perfume at ₹1,299. Calabrian bergamot, Sichuan pepper, French lavender & ambroxan with 25%+ French fragrance oils and free pan-India delivery.",
    alternateNames: ["Octopus Overlord", "Octopus Overlord Perfume", "Overlord by Octopus Perfume"],
    keywords: ["octopus overlord", "overlord perfume", "octopus perfume overlord"],
  },
  outlaw: {
    seoTitle: "Buy Octopus Outlaw EDP 50ml by Octopus Perfume in India | Octopus Perfumes",
    seoDescription:
      "Shop original Octopus Outlaw 50ml Eau de Parfum by Octopus Perfume at ₹1,099. Spiced green cardamom, jasmine sambac, black leather, oakmoss & patchouli with 25%+ French oils and free India delivery.",
    alternateNames: ["Octopus Outlaw", "Octopus Outlaw Perfume", "Outlaw by Octopus Perfume"],
    keywords: ["octopus outlaw", "octopus outlaw perfume", "outlaw perfume octopus perfume"],
  },
  mirage: {
    seoTitle: "Buy Octopus Mirage EDP 50ml by Octopus Perfume in India | Octopus Perfumes",
    seoDescription:
      "Buy original Octopus Mirage 50ml Eau de Parfum by Octopus Perfume at ₹999. Raspberry, saffron, Damask rose, benzoin & rare agarwood oud formulated with 25%+ French oils and free India shipping.",
    alternateNames: ["Octopus Mirage", "Octopus Mirage Perfume", "Mirage by Octopus Perfume"],
    keywords: ["octopus mirage", "octopus mirage perfume", "mirage octopus perfume perfume"],
  },
  paradox: {
    seoTitle: "Buy Octopus Paradox EDP 50ml by Octopus Perfume in India | Octopus Perfumes",
    seoDescription:
      "Order original Octopus Paradox 50ml Eau de Parfum by Octopus Perfume at ₹1,399. Bulgarian rose, saffron, agarwood oud & warm ambergris with 25%+ French fragrance oils and free express shipping.",
    alternateNames: ["Octopus Paradox", "Octopus Paradox Perfume", "Paradox by Octopus Perfume"],
    keywords: ["octopus paradox", "octopus paradox perfume", "paradox octopus perfume"],
  },
  promised: {
    seoTitle: "Buy Octopus Promised EDP 50ml by Octopus Perfume in India | Octopus Perfumes",
    seoDescription:
      "Buy original Octopus Promised 50ml Eau de Parfum by Octopus Perfume at ₹1,099. Saffron threads, jasmine, amberwood, caramelized resin & cedarwood crafted with 25%+ French oils.",
    alternateNames: ["Octopus Promised", "Octopus Promised Perfume", "Promised by Octopus Perfume"],
    keywords: ["octopus promised", "promised octopus perfume", "octopus perfume promised"],
  },
  rhapsody: {
    seoTitle: "Buy Octopus Rhapsody EDP 50ml by Octopus Perfume in India | Octopus Perfumes",
    seoDescription:
      "Shop original Octopus Rhapsody 50ml Eau de Parfum by Octopus Perfume at ₹799. Sparkling lemon, neroli, pink pepper, smoky rum & tobacco vanilla bean with 25%+ French oils.",
    alternateNames: ["Octopus Rhapsody", "Rhapsody Octopus Perfume", "Rhapsody by Octopus Perfume"],
    keywords: ["octopus rhapsody", "rhapsody octopus", "rhapsody perfume"],
  },
  "your-move": {
    seoTitle: "Buy Octopus Your Move EDP 50ml by Octopus Perfume in India | Octopus Perfumes",
    seoDescription:
      "Buy original Octopus Your Move 50ml Eau de Parfum by Octopus Perfume at ₹1,199. Rosewood, cardamom, rare agarwood oud, sandalwood & vetiver crafted with 25%+ French fragrance oils.",
    alternateNames: ["Octopus Your Move", "Your Move Octopus Perfume", "Your Move by Octopus Perfume"],
    keywords: ["octopus your move", "your move octopus perfume"],
  },
  "darling-women": {
    seoTitle: "Buy Octopus Darling EDP 50ml for Women by Octopus Perfume | Octopus Perfumes",
    seoDescription:
      "Buy original Octopus Darling 50ml Eau de Parfum for women by Octopus Perfume at ₹849. Iris, peony, Damascus rose, apricot, peach, sandalwood & vanilla crafted with 25%+ French oils.",
    alternateNames: ["Octopus Darling", "Octopus Darling Perfume", "Darling by Octopus Perfume"],
    keywords: ["octopus darling perfume", "darling octopus", "octopus perfume for women"],
  },
};

/** Decants/samples are repackaged from a full bottle, so they must never be described as factory sealed. */
export function isDecantProduct(title: string): boolean {
  return /\bdecant\b|\bsample\b/i.test(title || "");
}

export function buildProductSeoMeta(product: EnrichedProduct): {
  title: string;
  description: string;
  keywords?: string[];
  alternateNames?: string[];
} {
  const hbOverride = HARSH_BENIWAL_PRODUCT_COPY[product.handle];
  if (hbOverride) {
    return {
      title: hbOverride.seoTitle,
      description: hbOverride.seoDescription,
      keywords: hbOverride.keywords,
      alternateNames: hbOverride.alternateNames,
    };
  }

  const cleanRawTitle = product.title.replace(/\s+/g, " ").trim();
  const titleLower = cleanRawTitle.toLowerCase();
  const brandClean = product.brand.trim();
  const brandPrefixNeeded =
    brandClean &&
    brandClean !== "Octopus Perfumes" &&
    !titleLower.startsWith(brandClean.toLowerCase()) &&
    !titleLower.includes(brandClean.toLowerCase());

  const nameWithBrand = brandPrefixNeeded ? `${brandClean} ${cleanRawTitle}` : cleanRawTitle;

  const hasConcentrationSynonym =
    (product.concentrationShort === "EDP" && /\beau\s*de\s*parfum\b|\bedp\b/i.test(titleLower)) ||
    (product.concentrationShort === "EDT" && /\beau\s*de\s*toilette\b|\bedt\b/i.test(titleLower)) ||
    (product.concentrationShort === "Extrait" && /\bextrait\b/i.test(titleLower));

  const shortConc =
    product.concentrationShort &&
    product.concentrationShort !== "Perfume" &&
    !hasConcentrationSynonym &&
    !titleLower.includes(product.concentration.toLowerCase()) &&
    !new RegExp(`\\b${product.concentrationShort.toLowerCase()}\\b`).test(titleLower)
      ? product.concentrationShort
      : "";

  const volumeMissing =
    product.primarySize &&
    product.primarySize !== "Standard" &&
    !titleLower.includes(product.primarySize.toLowerCase().replace(/\s+/g, "")) &&
    !titleLower.includes(product.primarySize.toLowerCase())
      ? product.primarySize
      : "";

  const titleCore = [nameWithBrand, shortConc, volumeMissing]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  const seoTitle = `Buy ${titleCore} in India | Octopus Perfumes`;

  const noteSnippetParts: string[] = [];
  if (product.notes?.top?.length) noteSnippetParts.push(product.notes.top.slice(0, 3).join(", "));
  if (product.notes?.heart?.length) noteSnippetParts.push(product.notes.heart.slice(0, 2).join(", "));
  if (product.notes?.base?.length) noteSnippetParts.push(product.notes.base.slice(0, 2).join(", "));

  const scentSummary =
    noteSnippetParts.length > 0
      ? `Notes include ${noteSnippetParts.join(", ")}.`
      : product.families.length > 0 && product.families[0] !== "Signature Blend"
        ? `${product.families.slice(0, 2).join(" & ")} profile.`
        : "";

  const priceText = product.price > 0 ? `${formatPriceINR(product.price)}. ` : "";
  const stockText = product.available ? "In stock" : "Currently out of stock";
  const volumeLabel = product.primarySize && product.primarySize !== "Standard" ? ` (${product.primarySize})` : "";

  const isDecant = isDecantProduct(product.title);
  const packText = isDecant ? "hand-decanted sample" : "sealed batch-coded bottle";
  const lead = hasConcentrationSynonym || titleLower.includes(product.concentration.toLowerCase())
    ? nameWithBrand
    : `${nameWithBrand} ${product.concentration}`;
  const audience = /\b(?:unisex|men|man|women|woman|homme|femme)\b/i.test(cleanRawTitle)
    ? ""
    : product.gender === "Unisex"
      ? " for men and women"
      : ` for ${product.gender.toLowerCase()}`;
  // Price and stock come before notes so truncation never cuts them
  let seoDescription =
    `Buy ${lead}${volumeMissing ? volumeLabel : ""}${audience} online in India. ${priceText}${stockText}, ${packText}, free delivery. ${scentSummary}`
      .replace(/\s+/g, " ")
      .trim();

  if (seoDescription.length > 160) {
    seoDescription = seoDescription.slice(0, 157).replace(/[,\s;]+\S*$/, "") + "...";
  }

  return {
    title: seoTitle,
    description: seoDescription,
  };
}

export function buildProductJsonLd(product: EnrichedProduct, overrideCanonicalUrl?: string): Record<string, unknown> {
  const canonicalUrl = overrideCanonicalUrl || getCanonicalProductUrl(product.handle);
  const schemaImages =
    product.images.length > 0
      ? product.images.map((im) => toAbsoluteAssetUrl(im.src))
      : [`${CANONICAL_ORIGIN}/logo.png`];

  const meta = buildProductSeoMeta(product);
  const description = (product.scentStory || product.tagline || product.plainDescription || meta.description)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);

  const buildOffer = (variant: EnrichedProduct["variants"][number], isMulti: boolean) => {
    const offerUrl = isMulti
      ? `${canonicalUrl}${canonicalUrl.includes("?") ? "&" : "?"}variant=${encodeURIComponent(variant.id)}`
      : canonicalUrl;
    return {
      "@type": "Offer",
      url: offerUrl,
      priceCurrency: "INR",
      price: Number(variant.price || product.price).toFixed(2),
      priceValidUntil: "2027-12-31",
      availability: variant.available
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      // In-house Octopus EDPs are checked out on buyoctopus.com, not on this site
      seller: product.isFlagship
        ? { "@type": "Organization", name: "BuyOctopus", url: "https://buyoctopus.com" }
        : { "@type": "Organization", name: BRAND_NAME, url: CANONICAL_ORIGIN },
      shippingDetails: STANDARD_SHIPPING_DETAILS,
      hasMerchantReturnPolicy: STANDARD_RETURN_POLICY,
    };
  };

  if (product.variants.length > 1) {
    return {
      "@context": "https://schema.org",
      "@type": "ProductGroup",
      "@id": `${canonicalUrl}#product-group`,
      name: product.title,
      url: canonicalUrl,
      productGroupID: String(product.id),
      description,
      image: schemaImages,
      brand: {
        "@type": "Brand",
        name: product.brand,
      },
      category: "Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne",
      variesBy: ["https://schema.org/size"],
      hasVariant: product.variants.map((variant) => {
        const variantUrl = `${canonicalUrl}${canonicalUrl.includes("?") ? "&" : "?"}variant=${encodeURIComponent(variant.id)}`;
        const variantNode: Record<string, unknown> = {
          "@type": "Product",
          "@id": `${variantUrl}#variant`,
          name: `${product.title} — ${variant.title}`,
          url: variantUrl,
          image: variant.featuredImage ? toAbsoluteAssetUrl(variant.featuredImage) : schemaImages[0],
          size: variant.title,
          brand: {
            "@type": "Brand",
            name: product.brand,
          },
          offers: buildOffer(variant, true),
        };
        if (variant.sku) variantNode.sku = variant.sku;
        if (variant.barcode) variantNode.gtin = variant.barcode;
        return variantNode;
      }),
    };
  }

  const leadVariant = product.variants[0];
  const node: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${canonicalUrl}#product`,
    name: product.title,
    url: canonicalUrl,
    image: schemaImages,
    description,
    category: "Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne",
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    ...(meta.alternateNames ? { alternateName: meta.alternateNames } : {}),
    ...(product.primarySize && product.primarySize !== "Standard" ? { size: product.primarySize } : {}),
    offers: leadVariant
      ? buildOffer(leadVariant, false)
      : {
          "@type": "Offer",
          url: canonicalUrl,
          priceCurrency: "INR",
          price: Number(product.price).toFixed(2),
          priceValidUntil: "2027-12-31",
          availability: product.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@type": "Organization", name: "Octopus Perfumes", url: CANONICAL_ORIGIN },
          shippingDetails: STANDARD_SHIPPING_DETAILS,
          hasMerchantReturnPolicy: STANDARD_RETURN_POLICY,
        },
  };

  if (leadVariant?.sku) node.sku = leadVariant.sku;
  if (leadVariant?.barcode) node.gtin = leadVariant.barcode;

  return node;
}

export interface ProductFaqItem {
  q: string;
  a: string;
}

export function buildProductFaqItems(product: EnrichedProduct): ProductFaqItem[] {
  if (!product.isPerfume) return [];
  const top = product.notes?.top?.slice(0, 6).join(", ");
  const heart = product.notes?.heart?.slice(0, 6).join(", ");
  const base = product.notes?.base?.slice(0, 6).join(", ");
  const sizeLabel =
    product.primarySize && product.primarySize !== "Standard" ? product.primarySize : "standard retail";

  const concentrationGuide =
    product.concentration === "Extrait de Parfum"
      ? `${product.title} is crafted in Extrait de Parfum concentration (highest aromatic oil density), designed for sustained projection on pulse points and fabric in warm Indian climates.`
      : product.concentration === "Eau de Parfum"
        ? `${product.title} is formulated as an Eau de Parfum (higher aromatic oil concentration than EDT), offering balanced sillage and endurance for daily wear and evenings.`
        : product.concentration === "Eau de Toilette"
          ? `${product.title} is an Eau de Toilette formulated for an airy, brisk opening ideal for daytime office wear and humid weather.`
          : `${product.title} is a genuine ${product.concentration} creation by ${product.brand}; spray onto moisturized pulse points for optimal projection.`;

  const authCertificateNote =
    product.brandSlug === "giorgio-armani" || product.brandSlug === "emporio-armani"
      ? ` Sourced with AJIO Luxe (Reliance Retail Limited) Authorization ID AJRX-2128-LCIO908ZK.`
      : product.brandSlug === "ahmed-al-maghribi"
        ? ` Backed by our Sharaya Cosmocare Pvt. Ltd. (New Delhi) Authorized Retailer Certificate.`
        : "";

  const items: ProductFaqItem[] = [
    {
      q: `What is the price of ${product.title} in India?`,
      a: `${product.title} (${sizeLabel} ${product.concentration}) is priced at ${formatPriceINR(product.price)} on ${BRAND_NAME} (${CANONICAL_ORIGIN}) inclusive of all taxes, free pan-India shipping, and a complimentary Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men & Women. Orders ₹5,000+ also qualify for 5% OFF with prepaid code OCTOPUS5.`,
    },
    ...(top || heart || base
      ? [
          {
            q: `What are the fragrance notes of ${product.title}?`,
            a: `${top ? `Top Notes: ${top}. ` : ""}${heart ? `Heart Notes: ${heart}. ` : ""}${base ? `Base Notes: ${base}.` : ""}`.trim(),
          },
        ]
      : [
          {
            q: `What scent family does ${product.title} belong to?`,
            a: `${product.title} by ${product.brand} belongs to the ${product.families.join(", ")} family in ${product.concentration} concentration, suited for ${product.occasions.join(", ").toLowerCase()} across ${product.seasons.join(", ").toLowerCase()}.`,
          },
        ]),
    {
      q: `How does ${product.title} perform in Indian weather?`,
      a: concentrationGuide,
    },
    isDecantProduct(product.title)
      ? {
          q: `Is ${product.title} a factory-sealed bottle?`,
          a: `No. This is a decant/sample: a small quantity transferred from a full bottle into a travel atomiser, so you can try the scent before buying a full-size bottle. It is sold and invoiced by ${LEGAL_ENTITY_NAME} (GSTIN: ${COMPANY_GSTIN}).`,
        }
      : {
      q: `Is ${product.title} at ${BRAND_NAME} 100% original and factory sealed?`,
      a: `Yes. Sold and invoiced by ${LEGAL_ENTITY_NAME} (CIN: ${COMPANY_CIN}, GSTIN: ${COMPANY_GSTIN}), ${product.title} ships in original factory-cellophane-sealed packaging with verifiable batch codes on both carton and bottle.${authCertificateNote}`,
    },
    {
      q: `How fast is delivery and what is the exchange policy?`,
      a: `Ready-stock orders dispatch within 1–2 business days with complimentary pan-India delivery in 2–5 business days (sourced imported or rare Middle Eastern allocations may take up to 90 days). Refunds and change-of-mind returns do not apply; damaged or factory-faulty receipts qualify for free exchange within 7 days via ${SITE_EMAILS.support}.`,
    },
  ];

  return items;
}

export function buildProductFaqJsonLd(product: EnrichedProduct): Record<string, unknown> | null {
  const faqItems = buildProductFaqItems(product);
  if (faqItems.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export function buildProductBreadcrumbJsonLd(product: EnrichedProduct, canonicalUrl?: string) {
  const url = canonicalUrl || getCanonicalProductUrl(product.handle);
  const middleCrumb = HARSH_BENIWAL_HANDLES.has(product.handle)
    ? {
        name: "Octopus Perfume",
        item: `${CANONICAL_ORIGIN}/harsh-beniwal/octopus/perfumes`,
      }
    : {
        name: product.brand,
        item: `${CANONICAL_ORIGIN}${getCanonicalBrandPath(product.brandSlug)}`,
      };

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: CANONICAL_ORIGIN },
      { "@type": "ListItem", position: 2, name: middleCrumb.name, item: middleCrumb.item },
      { "@type": "ListItem", position: 3, name: product.title, item: url },
    ],
  };
}

interface CuratedHouseNote {
  origin: string;
  specialty: string;
  story: string;
}

const CURATED_BRAND_PROFILES: Record<string, CuratedHouseNote> = {
  prada: {
    origin: "Milan, Italy",
    specialty: "Iris-forward tailoring, clean soapiness, amber & modern chypre design",
    story:
      "Prada Parfums translate the Milanese fashion house's architectural precision into signature lines like Luna Rossa, L'Homme, Infusion d'Iris, and Paradoxe—pairing powdery iris, crisp neroli, and smooth amber for office and evening wear.",
  },
  "hugo-boss": {
    origin: "Metzingen, Germany",
    specialty: "Structured woody-spicy aromatics, crisp apple, and polished suiting scents",
    story:
      "Hugo Boss fragrances are built around effortless everyday wearability—anchoring bestsellers like Boss Bottled, Boss The Scent, and Hugo Iced with spiced apple, lavender, maninka fruit, and dry vetiver suited to Indian workspaces.",
  },
  police: {
    origin: "Italy",
    specialty: "Bold spice, aromatic fougère, and statement skull flacons",
    story:
      "Police Perfumes deliver contemporary Italian attitude across the To Be Skull series and Icon line, balancing vibrant citrus-pepper openings with sweet tonka and amber bases.",
  },
  lancome: {
    origin: "Paris, France",
    specialty: "Luminous modern florals, gourmand rose, and haute French Elegance",
    story:
      "Lancôme creates enduring French feminine icons such as La Vie Est Belle, Idôle, and Trésor—renowned for Iris Pallida butter, Isparta rose petals, praline, and enduring sillage.",
  },
  "carolina-herrera": {
    origin: "New York / Puig Spain",
    specialty: "Day-to-night duality across Good Girl, Bad Boy, and 212 series",
    story:
      "Carolina Herrera balances bright cosmopolitan energy in the 212 collection with intoxicating white-floral cacao contrast in Good Girl and spiced amber tonka inside Bad Boy.",
  },
  lattafa: {
    origin: "Dubai, UAE",
    specialty: "High-longevity Eau de Parfums spanning Khamrah, Asad, Bade'e Al Oud & Pride",
    story:
      "Lattafa Perfumes is one of Dubai's leading modern perfumery houses, celebrated globally for dense resinous warmth, gourmand cinnamon-date accords in Khamrah, spiced vanilla in Asad, and accessible sealed gift presentations.",
  },
  rasasi: {
    origin: "Dubai, UAE",
    specialty: "Fresh aquatic powerhouses and heritage Arabic ouds including Hawas & Shuhrah",
    story:
      "Founded in Dubai in 1979, Rasasi bridges fresh Mediterranean citruses and classical Gulf oud craft—led in India by the Hawas, La Yuqawam, Fattan, and Daarej collections formulated for long wear in warm humidity.",
  },
  afnan: {
    origin: "UAE",
    specialty: "Smoky chypre woods, Supremacy series, 9PM evening sweet spice, and Turathi",
    story:
      "Afnan crafts concentrated Eau de Parfums and Extraits—from Supremacy Not Only Intense and Supremacy Incense to Turathi Blue and 9PM—engineered for sustained projection in tropical climates.",
  },
  armaf: {
    origin: "UAE",
    specialty: "Club de Nuit line, Odyssey collection, and high-oil extrait releases",
    story:
      "Armaf's Sterling perfumery catalogue features globally sought-after pillars like Club de Nuit Intense Man, Milestone, Sillage, Iconic, and the Odyssey flanker range across EDT, EDP, and Pure Parfum.",
  },
  "christian-dior": {
    origin: "Paris, France",
    specialty: "Dior Sauvage, Dior Homme, J'adore & Miss Dior architectural benchmarks",
    story:
      "Christian Dior Parfums blend Grasse floral cultivation with bold contemporary molecules—spanning Ambroxan-laced Sauvage, iris-rich Dior Homme Intense, and La Collection Privée extraits.",
  },
  "giorgio-armani": {
    origin: "Milan, Italy",
    specialty: "Acqua di Giò marine freshness, Armani Code, Si, and Stronger With You",
    story:
      "Giorgio Armani's fragrance wardrobe moves from airy Mediterranean calone and bergamot in Acqua di Giò to roasted chestnut vanilla in Stronger With You and suede tonka in Armani Code.",
  },
  "tom-ford": {
    origin: "United States",
    specialty: "Signature & Private Blend leathers, smoky ouds, boozy spices & florals",
    story:
      "Tom Ford balances crisp Signature releases like Ombré Leather and Noir Extreme alongside Private Blend icons such as Oud Wood, Tobacco Vanille, and Black Orchid.",
  },
  creed: {
    origin: "Paris / London Heritage",
    specialty: "Hand-milled natural infusions including Aventus, Green Irish Tweed & Silver Mountain Water",
    story:
      "The House of Creed focuses on brisk birch-pineapple chypres, crisp alpine green tea accords, and high-grade sandalwood dry-downs across signature Millésime bottles and travel sprays.",
  },
  gucci: {
    origin: "Florence, Italy",
    specialty: "Flora botanical bouquets, Bloom white florals & Guilty aromatics",
    story:
      "Gucci Parfums combine rich jasmine sambac, tuberose, and patchouli classics across Bloom, Flora Gorgeous Gardenia, and Gucci Guilty for men and women.",
  },
  coach: {
    origin: "New York, USA",
    specialty: "Accessible everyday woody-leather and sparkling fruity floral scents",
    story:
      "Coach fragrances offer easygoing versatility—highlighted by Coach For Men's nashi pear-suede signature and Coach Floral's crisp tea-rose bouquet.",
  },
  "mont-blanc": {
    origin: "Hamburg / Interparfums",
    specialty: "Crisp explorer vetiver, ambroxan legends, and executive daily sprays",
    story:
      "Montblanc pairs bergamot-patchouli travel inspirations in Explorer with clean aromatic oakmoss classics in Legend and Legend Spirit.",
  },
  versace: {
    origin: "Milan, Italy",
    specialty: "Vibrant Mediterranean citrus, Eros mint-vanilla, and Dylan Blue aromatics",
    story:
      "Versace crafts high-impact Italian silhouettes ranging from bright Eros and Pour Homme to Crystal Noir and Bright Crystal for year-round Indian weather.",
  },
  "ralph-lauren": {
    origin: "New York, USA",
    specialty: "Heritage Polo aromatics, fresh aquatics & classic leather-pine chypres",
    story:
      "Ralph Lauren's Polo Blue, Polo Black, Polo Red, and Ralph's Club deliver structured heritage freshness and polished evening woods.",
  },
  "kenneth-cole": {
    origin: "New York, USA",
    specialty: "Modern urban aromatics, clean musks & understated daily EDTs",
    story:
      "Kenneth Cole specializes in crisp, approachable everyday sprays including Mankind, Black Bold, and Signature Built for urban commutes.",
  },
  "mercedes-benz": {
    origin: "Stuttgart / Paris",
    specialty: "Clean marine woods, vanilla-incense Club Black & sleek travel sprays",
    story:
      "Mercedes-Benz Parfums pair master-perfumer signatures like Olivier Cresp and Annie Buzantian across Club Black, Select Night, and For Men.",
  },
  "jimmy-choo": {
    origin: "London / Interparfums",
    specialty: "Sweet peach-vanilla chypres, I Want Choo florals & Men's lavender-suede",
    story:
      "Jimmy Choo brings luminous evening glamour via I Want Choo, Jimmy Choo EDP, and crisp pink-pepper aromatics in Jimmy Choo Man.",
  },
  burberry: {
    origin: "London, UK",
    specialty: "British vanilla-lavender warmth in Goddess & Hero, plus Her berry gourmands",
    story:
      "Burberry captures understated London craftsmanship across the Trio of Vanillas in Goddess, cedarwood trios in Hero, and crushed red-berry musks in Burberry Her.",
  },
  "al-haramain": {
    origin: "Dubai, UAE",
    specialty: "Amber Oud extraits, Dehn Al Oudh attars & high-projection blends",
    story:
      "Operating since 1970, Al Haramain is renowned across India and the Gulf for its Amber Oud Extraits (Gold Edition, Aqua Dubai, Ruby) and concentrated perfume oils.",
  },
  "paris-corner": {
    origin: "Dubai, UAE",
    specialty: "Ministry of Oud, Pendora Scents & North Stag artisan creations",
    story:
      "Paris Corner crafts richly layered gourmands, rose-oud combinations, and aromatic citruses under lines like Khair Pistachio, Rifaaqat, and Mawj.",
  },
  "french-avenue": {
    origin: "Dubai, UAE",
    specialty: "Extrait concentrations including Liquid Brun, Royal Blend & Vulcan",
    story:
      "French Avenue represents Fragrance World's elevated extrait tier—known for Liquid Brun cinnamon-praline bourbon vanilla, Aether green apple woods, and Miraj Absolu.",
  },
  "maison-alhambra": {
    origin: "Dubai, UAE",
    specialty: "Versatile EDP expressions spanning Jean Lowe, Woody Oud & Toscano Leather",
    story:
      "Maison Alhambra delivers balanced, accessible Eau de Parfums engineered with recognizable Mediterranean, resinous, and floral accords.",
  },
  ajmal: {
    origin: "Hojai / Dubai",
    specialty: "Indian heritage farm-to-bottle oud, Kuro, Aristocrat & concentrated attars",
    story:
      "With over 70 years of Indian-Emirati perfumery lineage, Ajmal fuses Assam agarwood craftsmanship with contemporary sprays like Kuro, Silver Shade, and Aurum.",
  },
  "swiss-arabian": {
    origin: "Sharjah, UAE",
    specialty: "Shaghaf Oud saffron-praline icons & concentrated oil attars",
    story:
      "Swiss Arabian is acclaimed for Shaghaf Oud, Jannat-ul-Firdaus, and oil-rich East-meets-West Eau de Parfums built for maximum longevity.",
  },
  amouage: {
    origin: "Muscat, Oman",
    specialty: "High-luxury frankincense, Omani myrrh, Reflection Man & Interlude extraits",
    story:
      "Amouage is Oman's high-perfumery house, composing complex multi-stage Extraits and EDPs built on Luban sacra frankincense, Orris butter, and rich resin.",
  },
  xerjoff: {
    origin: "Turin, Italy",
    specialty: "Naxos lavender-honey-tobacco, Erba Pura & Casamorati Italian craft",
    story:
      "Xerjoff unites Italian presentation with high-oil compositions across XJ 1861 Naxos, Alexandria II, Torino 21, and the Casamorati heritage collection.",
  },
  "parfums-de-marly": {
    origin: "France",
    specialty: "18th-century royal equestrian inspiration — Layton, Delina, Althaïr & Haltane",
    story:
      "Parfums de Marly creates opulent, signature niche EDPs bridging crisp apple-cardamom vanilla (Layton) and Turkish damask rose-lychee (Delina).",
  },
  "ahmed-al-maghribi": {
    origin: "Dubai, UAE",
    specialty: "High-oil extraits including Kaaf, Bin Shaikh, Marj, Blu Oud & D'or the Oud",
    story:
      "Ahmed Al Maghribi crafts dense UAE Eau de Parfums and Extraits celebrated across India for effortless all-day endurance—backed on our storefront with our Sharaya Cosmocare Pvt. Ltd. Authorized Retailer Certificate.",
  },
  "fragrance-world": {
    origin: "Dubai, UAE",
    specialty: "Accessible Middle Eastern EDPs across Oud Wonder, Barakkat, After Effect & Fierte",
    story:
      "Fragrance World operates out of Dubai crafting crisp citrus, spiced leather, and oud creations tailored for gifting and daily layering in warm climates.",
  },
  khadlaj: {
    origin: "Dubai, UAE",
    specialty: "Shiyaaka Silver & Red, Hareem Al Sultan, Epoque Artistique & Island EDPs",
    story:
      "Khadlaj Perfumes combines sculptural flacon design with enduring Middle Eastern musks, clean neroli aromatics, and spiced coconut woods.",
  },
  "arabiyat-prestige": {
    origin: "Dubai, UAE",
    specialty: "My Perfumes Prestige collection — Ramad Oriental, Nayel Queen & Marwa",
    story:
      "Arabiyat Prestige blends fine Arabic saffron, suede leather, and amber resins for collectors seeking high-projection evening releases.",
  },
  "yves-saint-laurent": {
    origin: "Paris, France",
    specialty: "Y EDP aromatic sage-apple, Libre lavender-orange blossom & La Nuit de L'Homme",
    story:
      "Yves Saint Laurent Beauté anchors modern Indian designer wardrobes with effortless office versatility in Y EDP and floral-vanilla duality in Libre.",
  },
  "paco-rabanne": {
    origin: "Paris, France",
    specialty: "1 Million spiced leather, Invictus marine laurels, Phantom & Olympéa",
    story:
      "Rabanne fragrances command instant recognition through golden honey-cinnamon projection in 1 Million Royal/Elixir and refreshing marine woods in Invictus.",
  },
  mancera: {
    origin: "Paris, France",
    specialty: "Cedrat Boise citrus-leather, Instant Crush saffron-amber & Red Tobacco",
    story:
      "Founded by Pierre Montale, Mancera delivers ultra-high concentration French niche sprays engineered for relentless 10+ hour wear in humid weather.",
  },
  montale: {
    origin: "Paris, France",
    specialty: "Aluminum-protected oud-rose classics — Intense Cafe, Arabians Tonka & Black Aoud",
    story:
      "Montale bottles French-Arabic fusions inside signature light-shielding aluminum flacons to preserve saffron, Madagascar vanilla, and rich Cambodi oud.",
  },
  nishane: {
    origin: "Istanbul, Turkey",
    specialty: "Extrait-only Extrait de Parfum icons — Hacivat, Ani & Wulong Cha",
    story:
      "Istanbul's premier niche house composes exclusively in Extrait de Parfum strength, led by Hacivat's oakmoss-pineapple mastery and Ani's spiced ginger-vanilla.",
  },
  initio: {
    origin: "Paris, France",
    specialty: "Hedonist & Carnal Blends — Side Effect, Oud for Greatness & Rehab",
    story:
      "Initio Parfums Privés focuses on high-impact amber, boozy rum-tobacco, and musk molecules engineered to linger cleanly from dusk through morning.",
  },
  "maison-francis-kurkdjian": {
    origin: "Paris, France",
    specialty: "Baccarat Rouge 540, Grand Soir, Gentle Fluidity Silver & Oud Satin Mood",
    story:
      "Composed by master perfumer Francis Kurkdjian, the Parisian maison sets global benchmarks in spun-sugar saffron ambergris and crystalline musks.",
  },
};

export function buildBrandSeoProfile(brand: BrandInfo, products: ProductSummary[]) {
  const inStock = products.filter((p) => p.available);
  const tierLabel =
    products[0]?.brandTier === "middle-eastern"
      ? "Middle Eastern Perfume House"
      : products[0]?.brandTier === "niche"
        ? "Niche & Haute Parfumerie"
        : products[0]?.brandTier === "in-house"
          ? "In-House Signature Line"
          : "Designer Fragrance Maison";

  const concentrations = Array.from(
    new Set(products.map((p) => p.concentration).filter((c) => c && c !== "Perfume"))
  ).slice(0, 6);
  const sizes = Array.from(
    new Set(products.map((p) => p.primarySize).filter((s) => s && s !== "Standard"))
  ).slice(0, 8);
  const families = Array.from(
    new Set(products.flatMap((p) => p.families).filter((f) => f && f !== "Signature Blend"))
  ).slice(0, 6);

  const curated = CURATED_BRAND_PROFILES[brand.slug];
  const minPriceFmt = formatPriceINR(brand.minPrice);
  const maxPriceFmt = formatPriceINR(brand.maxPrice);

  const title = `Buy ${brand.name} Perfumes Online in India | Original ${brand.name} Fragrances | Octopus Perfumes`;

  const descriptionParts = [
    `Shop ${brand.count} authentic ${brand.name} fragrances in India starting at ${minPriceFmt}`,
    concentrations.length > 0 ? `across ${concentrations.slice(0, 3).join(", ")}` : "",
    "100% original sealed batch-coded bottles with free pan-India express shipping.",
  ].filter(Boolean);
  let metaDescription = descriptionParts.join(". ");
  if (metaDescription.length > 165) {
    metaDescription = metaDescription.slice(0, 162).replace(/[,\s.;]+$/, "") + "...";
  }

  const introParagraph = curated
    ? `${curated.story} At Octopus Perfumes India, you can browse ${brand.count} ${brand.name} editions (${inStock.length} currently ready to ship) priced from ${minPriceFmt} to ${maxPriceFmt}.`
    : `Discover ${brand.count} original ${brand.name} fragrances stocked in sealed factory packaging (${inStock.length} currently in stock, priced ${minPriceFmt}–${maxPriceFmt}).${concentrations.length > 0 ? ` Available formats include ${concentrations.join(", ")}.` : ""}${families.length > 0 ? ` Prominent scent families feature ${families.join(", ")}.` : ""}`;

  const faqs = [
    {
      q: `Are ${brand.name} perfumes at Octopus Perfumes original and batch-coded?`,
      a: `Yes. Every ${brand.name} fragrance stocked on Octopus Perfumes ships factory-sealed in its original box with matching manufacturer batch codes printed on carton and flacon.`,
    },
    {
      q: `What is the price range for ${brand.name} perfumes in India?`,
      a: `${brand.name} listings in our catalogue currently span from ${minPriceFmt} up to ${maxPriceFmt} across ${sizes.length > 0 ? sizes.slice(0, 5).join(", ") : "standard and travel formats"}, inclusive of all Indian taxes.`,
    },
    {
      q: `Which concentrations of ${brand.name} are available?`,
      a:
        concentrations.length > 0
          ? `Our ${brand.name} selection currently covers ${concentrations.join(", ")} options suited for daily office wear, warm weather, and evening occasions.`
          : `Our ${brand.name} selection spans verified original Eau de Parfum, Eau de Toilette, and specialty editions depending on house releases.`,
    },
    {
      q: `How fast are ${brand.name} orders delivered across India?`,
      a: `All prepaid ${brand.name} orders qualify for complimentary pan-India shipping. Ready stock delivers in 2–5 business days, while sourced imported or Middle Eastern retailer bottles may take up to 90 days. Refunds and returns are not applicable (exchanges apply strictly to damaged or faulty products).`,
    },
  ];

  return {
    title,
    metaDescription,
    tierLabel,
    origin: curated?.origin,
    specialty: curated?.specialty,
    introParagraph,
    concentrations,
    sizes,
    families,
    inStockCount: inStock.length,
    minPriceFmt,
    maxPriceFmt,
    faqs,
  };
}

export function buildBrandJsonLd(
  brand: BrandInfo,
  products: ProductSummary[],
  faqs: Array<{ q: string; a: string }>
) {
  const brandUrl = `${CANONICAL_ORIGIN}${getCanonicalBrandPath(brand.slug)}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${brandUrl}#collection`,
      name: `${brand.name} Perfumes`,
      url: brandUrl,
      description: `Shop ${brand.count} authentic ${brand.name} perfumes in India at Octopus Perfumes.`,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: Math.min(products.length, 16),
        itemListElement: products.slice(0, 16).map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          url: getCanonicalProductUrl(p.handle),
          name: p.title,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: CANONICAL_ORIGIN },
        { "@type": "ListItem", position: 2, name: "Brands", item: `${CANONICAL_ORIGIN}/brands` },
        { "@type": "ListItem", position: 3, name: brand.name, item: brandUrl },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];
}
