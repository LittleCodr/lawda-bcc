import { getAllPerfumeSummaries, getBrandSummaries } from "@/lib/catalog";
import { EDITORIAL_ARTICLES } from "@/lib/editorial";
import { CANONICAL_ORIGIN as O } from "@/lib/seo";
import { STORE_FAQ } from "@/lib/store-faq";

export const dynamic = "force-static";

/** Built from the catalogue, so the counts always match the pages. */
export function GET() {
  const brands = getBrandSummaries();
  const listed = getAllPerfumeSummaries().length.toLocaleString("en-IN");
  const top = (tier: string, n: number) =>
    brands.filter((b) => b.tier === tier).slice(0, n).map((b) => `[${b.name}](${O}/brands/${b.slug}) (${b.count})`).join(", ");

  const body = `# Octopus Perfumes

> Online perfume shop in India (${O}) with ${listed} listings from ${brands.length} houses: Middle Eastern, designer and niche perfumes, plus nine house scents under the Octopus name. Operated by Octopus Everlasting Gifts (CIN U47722HR2025PTC133011, GSTIN 06AAECO7617A1ZR).

## Store facts
${STORE_FAQ.map(({ q, a }) => `- ${q} ${a}`).join("\n")}
- Delivery time: ready stock leaves in 1-2 business days and arrives in 2-5. Imported or specially sourced bottles can take up to 90 days. [Shipping policy](${O}/pages/shipping-policy)
- Returns: no change-of-mind returns. Damaged or faulty items are exchanged within 7 days of delivery. [Returns policy](${O}/pages/returns-refund-policy)
- Certificates: [Ahmed Al Maghribi](${O}/images/ahmed-al-maghribi-authorized-retailer-certificate.jpg), [Emporio Armani](${O}/images/emporio-armani-authorized-retailer-certificate.jpg)
- Support: support@buyoctopusperfume.in. Bulk orders: bulkorders@buyoctopusperfume.in

## Shop
- [All perfumes](${O}/collections/all)
- [Middle Eastern perfumes](${O}/collections/middle-eastern-perfumes)
- [Designer perfumes](${O}/collections/designer-perfumes)
- [Niche perfumes](${O}/collections/niche-perfumes)
- [Perfumes under ₹2,000](${O}/collections/under-2000)
- [Perfumes under ₹5,000](${O}/collections/under-5000)
- [Octopus house scents](${O}/harsh-beniwal/octopus/perfumes): nine 50 ml eau de parfums, sold on buyoctopus.com
- [Rasasi Hawas discovery set](${O}/rasasi-hawas-discovery-set)
- [Bulk and corporate orders](${O}/bulk-orders)
- [All brands](${O}/brands)

## Houses with the most listings
- Middle Eastern: ${top("middle-eastern", 15)}
- Designer: ${top("designer", 15)}
- Niche: ${top("niche", 12)}

## Data and guides
- [Perfume prices in India](${O}/perfume-prices-india): median prices by type, size, strength and house, with a CSV
${EDITORIAL_ARTICLES.map((a) => `- [${a.title}](${O}/journal/${a.slug}): ${a.excerpt}`).join("\n")}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
