import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  getAllPerfumeSummaries,
  getAllProducts,
  getProductByHandle,
  getSimilarProducts,
  toGridSummary,
  toProductSummary,
} from "@/lib/catalog";
import {
  HARSH_BENIWAL_HANDLES,
  buildProductBreadcrumbJsonLd,
  buildProductFaqJsonLd,
  buildProductJsonLd,
  buildProductSeoMeta,
  getCanonicalProductPath,
  getCanonicalProductUrl,
  isIndexableProduct,
  toAbsoluteAssetUrl,
} from "@/lib/seo";
import ProductUI from "@/app/products/[slug]/ProductUI";

// Pure Static Site Generation (SSG) - Serves 100% from Vercel Global Edge CDN with zero ISR cost
export const dynamicParams = false;
export const revalidate = false;

export async function generateStaticParams() {
  return getAllProducts(false)
    .filter(
      (p) =>
        !HARSH_BENIWAL_HANDLES.has(p.handle) &&
        p.handle !== "rasasi-hawas-discovery-set" &&
        p.handle !== "french-avenue-eau-de-brun"
    )
    .sort((a, b) => {
      if (a.available !== b.available) return a.available ? -1 : 1;
      if (a.isBestseller !== b.isBestseller) return a.isBestseller ? -1 : 1;
      return b.discountPct - a.discountPct;
    })
    .slice(0, 3000)
    .map((p) => ({ slug: p.handle }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductByHandle(slug);
  if (!product) {
    return {
      title: "Product Not Found | Octopus Perfumes",
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = getCanonicalProductUrl(product.handle);
  const seo = buildProductSeoMeta(product);
  const imageUrl = toAbsoluteAssetUrl(product.images[0]?.src);
  const indexable = isIndexableProduct(product);

  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: canonicalUrl,
      siteName: "Octopus Perfumes",
      images: [
        {
          url: imageUrl,
          alt: product.images[0]?.alt || `${product.brand} ${product.title}`,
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

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (
    HARSH_BENIWAL_HANDLES.has(slug) ||
    slug === "rasasi-hawas-discovery-set" ||
    slug === "french-avenue-eau-de-brun"
  ) {
    permanentRedirect(getCanonicalProductPath(slug));
  }

  const product = getProductByHandle(slug);
  if (!product) {
    notFound();
  }

  const summary = toGridSummary(toProductSummary(product));
  const similarProducts = getSimilarProducts(product, 10).map(toGridSummary);
  const sameBrandProducts = getAllPerfumeSummaries()
    .filter(
      (p) =>
        p.brandSlug === product.brandSlug &&
        p.handle !== product.handle &&
        p.available
    )
    .slice(0, 10)
    .map(toGridSummary);

  const productSchema = buildProductJsonLd(product);
  const breadcrumbSchema = buildProductBreadcrumbJsonLd(product);
  const faqSchema = buildProductFaqJsonLd(product);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      <ProductUI
        product={product}
        summary={summary}
        similarProducts={similarProducts}
        sameBrandProducts={sameBrandProducts}
      />
    </>
  );
}
