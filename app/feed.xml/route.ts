import productsData from "@/lib/data/products.json";
import {
  CANONICAL_ORIGIN,
  HARSH_BENIWAL_HANDLES,
  getCanonicalProductPath,
  toAbsoluteAssetUrl,
} from "@/lib/seo";

// Revalidate once every 24 hours to cache on Vercel Edge CDN and eliminate function CPU & Fast Origin Transfer costs
export const revalidate = false;

interface FeedVariant {
  id: string | number;
  title?: string | null;
  price?: string | number | null;
  compare_at_price?: string | number | null;
  available?: boolean;
  barcode?: string | null;
  sku?: string | null;
}

interface FeedImage {
  src?: string | null;
  local_src?: string | null;
  localPath?: string | null;
}

interface FeedProduct {
  id: string | number;
  title?: string;
  handle?: string;
  product_type?: string | null;
  body_html?: string | null;
  vendor?: string | null;
  tags?: string[] | string | null;
  variants?: FeedVariant[];
  images?: FeedImage[];
}

function isEligiblePerfumeFeedProduct(p: FeedProduct): boolean {
  if (!p || !p.title || !p.handle || !p.variants || p.variants.length === 0) return false;
  if (Number(p.variants[0].price || 0) <= 0) return false;
  const pType = (p.product_type || "").trim();
  const isPerfType = /^(Perfume|Perfume & Cologne|perf)$/i.test(pType);
  if (!isPerfType) return false;
  if (/\bgift card\b|\bblotter\b|\bstrips\b/i.test(p.title)) return false;
  return true;
}

function detectFeedGender(title: string, tags?: string[] | string | null): string {
  const tagStr = Array.isArray(tags) ? tags.join(" ") : String(tags || "");
  const hay = `${title} ${tagStr}`.toLowerCase();
  if (/\bunisex\b|\bfor women and men\b|\bfor men and women\b/.test(hay)) return "unisex";
  if (/\bfor women\b|\bwomen\b|\bfemme\b|\bpour femme\b|\bher\b|\bwoman\b/.test(hay)) return "female";
  if (/\bfor men\b|\bmen\b|\bhomme\b|\bpour homme\b|\bhim\b|\bman\b/.test(hay)) return "male";
  return "unisex";
}

function extractFeedSize(variantTitle?: string | null, productTitle?: string): string {
  if (variantTitle && variantTitle !== "Default Title") return variantTitle;
  const m = String(productTitle || "").match(/\b(\d+(?:\.\d+)?\s*(?:ml|g|oz|x\s*\d+\s*ml))\b/i);
  return m ? m[1].replace(/\s+/g, "").toLowerCase() : "";
}

export async function GET(request: Request) {
  const DOMAIN = CANONICAL_ORIGIN;

  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") || "1") || 1);
  const limit = Math.min(1200, Math.max(1, Number(url.searchParams.get("limit") || "1000") || 1000));

  const validProducts = (productsData as FeedProduct[])
    .filter(isEligiblePerfumeFeedProduct)
    .slice((page - 1) * limit, page * limit);

  const itemsXml = validProducts
    .map((product) => {
      const variants = product.variants || [];
      const isMultiVariant = variants.length > 1;
      const basePath = getCanonicalProductPath(product.handle!);
      const gender = detectFeedGender(product.title || "", product.tags);

      return variants
        .map((variant) => {
          const currentPrice = Number(variant.price || 0);
          if (currentPrice <= 0) return "";
          const comparePrice = Number(variant.compare_at_price || 0);
          const hasDiscount = comparePrice > currentPrice;

          const variantTitle =
            variant.title && variant.title !== "Default Title"
              ? `${product.title} - ${variant.title}`
              : product.title;

          const cleanDesc =
            (product.body_html || "")
              .replace(/<[^>]*>?/gm, " ")
              .replace(/https?:\/\/[^\s]+/gi, "")
              .replace(/Perfume Network\s*India|Perfume\s*Palace|Friday\s*Charm|Belvish/gi, "Octopus Perfumes")
              .replace(/\s+/g, " ")
              .trim()
              .substring(0, 750) ||
            `${product.title} 100% authentic factory-sealed fragrance with free pan-India shipping.`;

          const allImages = (product.images || [])
            .map((img) => toAbsoluteAssetUrl(img.local_src || img.localPath || img.src))
            .filter((src) => Boolean(src) && !/\.svg$/i.test(src));

          const mainImage = allImages[0] || `${DOMAIN}/logo.png`;
          const additionalImages = allImages.slice(1, 10);

          const variantUrl = isMultiVariant
            ? `${DOMAIN}${basePath}?variant=${variant.id}`
            : `${DOMAIN}${basePath}`;

          const isHarshBeniwal =
            product.vendor === "Octopus Perfumes by Harsh Beniwal" ||
            HARSH_BENIWAL_HANDLES.has(product.handle || "");

          const brand =
            product.vendor ||
            (isHarshBeniwal ? "Octopus Perfumes by Harsh Beniwal" : "Octopus Perfumes");
          const sizeAttr = extractFeedSize(variant.title, product.title);
          const gtin = variant.barcode ? String(variant.barcode).trim() : "";
          const sku = variant.sku ? String(variant.sku).trim() : "";

          return `
    <item>
      <g:id>${isMultiVariant ? `${product.id}_${variant.id}` : product.id}</g:id>
      <g:title><![CDATA[${variantTitle}]]></g:title>
      <g:description><![CDATA[${cleanDesc}]]></g:description>
      <g:link>${variantUrl}</g:link>
      <g:image_link>${mainImage}</g:image_link>
      ${additionalImages.map((img: string) => `<g:additional_image_link>${img}</g:additional_image_link>`).join("\n      ")}
      <g:condition>new</g:condition>
      <g:availability>${variant.available !== false ? "in_stock" : "out_of_stock"}</g:availability>
      <g:price>${hasDiscount ? comparePrice.toFixed(2) : currentPrice.toFixed(2)} INR</g:price>
      ${hasDiscount ? `<g:sale_price>${currentPrice.toFixed(2)} INR</g:sale_price>` : ""}
      <g:brand><![CDATA[${brand}]]></g:brand>
      <g:google_product_category>479</g:google_product_category>
      <g:product_type><![CDATA[Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne]]></g:product_type>
      ${isMultiVariant ? `<g:item_group_id>${product.id}</g:item_group_id>` : ""}
      ${sizeAttr ? `<g:size><![CDATA[${sizeAttr}]]></g:size>` : ""}
      <g:gender>${gender}</g:gender>
      <g:age_group>adult</g:age_group>
      <g:identifier_exists>${gtin ? "yes" : "no"}</g:identifier_exists>
      ${gtin ? `<g:gtin>${gtin}</g:gtin>` : ""}
      ${gtin && sku ? `<g:mpn>${sku}</g:mpn>` : ""}
      <g:shipping>
        <g:country>IN</g:country>
        <g:service>Standard</g:service>
        <g:price>0.00 INR</g:price>
      </g:shipping>
    </item>`;
        })
        .join("");
    })
    .join("");

  const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Octopus Perfumes India — Product Feed</title>
    <link>${DOMAIN}</link>
    <description>Factory-sealed authentic designer, Middle Eastern, niche, and Octopus Perfumes by Harsh Beniwal in India.</description>
${itemsXml}
  </channel>
</rss>`;

  return new Response(xmlContent, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800",
    },
  });
}
