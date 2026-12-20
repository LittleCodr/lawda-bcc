import { notFound, permanentRedirect } from "next/navigation";
import ProductUI from "@/app/products/[slug]/ProductUI";
import scrapedPerfumes from "@/harsh-beniwal/octopus/perfumes/scraped_products.json";
import {
  getAllPerfumeSummaries,
  getProductByHandle,
  getSimilarProducts,
  toGridSummary,
  toProductSummary,
} from "@/lib/catalog";
import {
  CANONICAL_ORIGIN,
  buildProductBreadcrumbJsonLd,
  buildProductJsonLd,
  buildProductSeoMeta,
  getCanonicalProductUrl,
  toAbsoluteAssetUrl,
} from "@/lib/seo";

// Pure Static Site Generation (SSG)
export const dynamicParams = false;
export const revalidate = false;

interface ScrapedHBItem {
  id: number;
  title: string;
  handle: string;
  price?: number;
  compareAtPrice?: number;
  sku?: string;
  tagline?: string;
  images?: Array<{
    id?: string | number;
    src?: string;
    url?: string;
    localPath?: string;
    local_src?: string;
    alt?: string;
  }>;
}

export function generateStaticParams() {
  return (scrapedPerfumes as ScrapedHBItem[])
    .filter((p) => p.handle !== "darling")
    .map((p) => ({
      slug: p.handle,
    }));
}

function getScrapedProduct(slug: string): ScrapedHBItem | null {
  const perfumes = scrapedPerfumes as ScrapedHBItem[];
  return perfumes.find((p) => p.handle === slug || String(p.id) === slug) || null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const resolvedSlug = slug === "darling" ? "darling-women" : slug;
  const enriched = getProductByHandle(resolvedSlug) || getProductByHandle(`${resolvedSlug}-women`);
  const scraped = getScrapedProduct(resolvedSlug);

  if (!enriched && !scraped) {
    return {
      title: "Perfume Not Found | Octopus Perfumes by Harsh Beniwal",
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = getCanonicalProductUrl(enriched?.handle || resolvedSlug);

  if (enriched) {
    const seo = buildProductSeoMeta(enriched);
    const imageUrl = toAbsoluteAssetUrl(enriched.images[0]?.src);

    return {
      title: seo.title,
      description: seo.description,
      keywords: seo.keywords,
      alternates: {
        canonical: canonicalUrl,
      },
      robots: { index: true, follow: true },
      openGraph: {
        title: seo.title,
        description: seo.description,
        url: canonicalUrl,
        siteName: "Octopus Perfumes",
        images: [
          {
            url: imageUrl,
            width: 800,
            height: 800,
            alt: enriched.images[0]?.alt || seo.title,
          },
        ],
        locale: "en_IN",
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: seo.title,
        description: seo.description,
        images: [imageUrl],
      },
    };
  }

  const cleanTitle = scraped!.title.replace(/\s*-\s*50ML\s+EDP.*$/gi, "").trim();
  const title = `Buy Octopus ${cleanTitle} EDP 50ml by Harsh Beniwal in India | Octopus Perfumes`;
  const description = `Shop original Octopus ${cleanTitle} 50ml Eau de Parfum by Harsh Beniwal in India. Crafted with 25%+ French oils and complimentary pan-India express shipping.`;
  const rawImg =
    scraped!.images?.[0]?.localPath ||
    scraped!.images?.[0]?.local_src ||
    scraped!.images?.[0]?.url ||
    scraped!.images?.[0]?.src ||
    "/logo.png";
  const imageUrl = toAbsoluteAssetUrl(rawImg);

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Octopus Perfumes",
      images: [{ url: imageUrl, alt: title }],
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function HarshBeniwalProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (slug === "darling") {
    permanentRedirect("/harsh-beniwal/octopus/perfumes/darling-women");
  }

  const enriched =
    getProductByHandle(slug) || getProductByHandle(`${slug}-women`);

  if (!enriched) {
    notFound();
  }

  const canonicalUrl = getCanonicalProductUrl(enriched.handle);
  const productSchema = buildProductJsonLd(enriched, canonicalUrl);
  const breadcrumbsSchema = buildProductBreadcrumbJsonLd(enriched, canonicalUrl);

  const cleanName = enriched.title.replace(/\s*-\s*50ML.*$/i, "").trim();
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `What concentration is Octopus ${cleanName} perfume?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Octopus ${cleanName} by Harsh Beniwal is bottled in a 50ML Eau De Parfum (EDP) formulated with 25%+ imported French fragrance oils.`,
        },
      },
      {
        "@type": "Question",
        name: `Is Octopus ${cleanName} original and authentic?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Yes. Every Octopus ${cleanName} 50ML bottle purchased on ${CANONICAL_ORIGIN} ships factory-sealed directly from Octopus Perfumes.`,
        },
      },
      {
        "@type": "Question",
        name: "What is the delivery time and exchange policy in India?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Prepaid ready-stock orders ship free across India with 1–2 business days handling and 2–5 business days transit. Refunds and general returns are not applicable; verified transit-damaged or faulty items qualify for exchange.",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <ProductUI
        product={enriched}
        summary={toGridSummary(toProductSummary(enriched))}
        similarProducts={getSimilarProducts(enriched, 10).map(toGridSummary)}
        sameBrandProducts={getAllPerfumeSummaries()
          .filter((p) => p.isFlagship && p.handle !== enriched.handle)
          .map(toGridSummary)}
      />
    </>
  );
}
