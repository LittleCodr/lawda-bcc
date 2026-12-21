import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ShieldCheck, Truck, Sparkles, BookOpen, ChevronDown } from "lucide-react";
import {
  getAllPerfumeSummaries,
  getBrandSummaries,
  filterProducts,
  sortProducts,
  formatPriceINR,
  toGridSummary,
} from "@/lib/catalog";
import { getBrandBySlug } from "@/lib/brands";
import { EDITORIAL_ARTICLES } from "@/lib/editorial";
import {
  CANONICAL_ORIGIN,
  buildBrandJsonLd,
  buildBrandSeoProfile,
  getCanonicalBrandPath,
  getCanonicalProductPath,
  isIndexableBrand,
  normalizeBrandSlug,
  toAbsoluteAssetUrl,
} from "@/lib/seo";
import CatalogExplorer from "@/components/CatalogExplorer";

export const dynamicParams = false;
export const revalidate = false;

export async function generateStaticParams() {
  return getBrandSummaries()
    .filter((b) => {
      const clean = b.slug.toLowerCase().trim();
      const norm = normalizeBrandSlug(clean);
      return (
        norm !== "octopus-perfumes-by-harsh-beniwal" &&
        norm !== "octopus-perfume" &&
        clean === norm
      );
    })
    .map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const brand = getBrandBySlug(slug);
  if (!brand) {
    return {
      title: "Brand Not Found | Octopus Perfumes",
      robots: { index: false, follow: false },
    };
  }

  const allPerfumes = getAllPerfumeSummaries();
  const brandProducts = filterProducts(allPerfumes, { brands: [brand.slug] });
  const profile = buildBrandSeoProfile(brand, brandProducts);
  const canonicalUrl = `${CANONICAL_ORIGIN}${getCanonicalBrandPath(brand.slug)}`;
  const imageUrl = toAbsoluteAssetUrl(brand.sampleImage);
  const indexable = isIndexableBrand(brand);

  return {
    title: profile.title,
    description: profile.metaDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title: profile.title,
      description: profile.metaDescription,
      url: canonicalUrl,
      siteName: "Octopus Perfumes",
      images: [{ url: imageUrl, alt: `${brand.name} Perfumes` }],
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: profile.title,
      description: profile.metaDescription,
      images: [imageUrl],
    },
  };
}

export default async function BrandCollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cleanSlug = slug.toLowerCase().trim();
  const normalized = normalizeBrandSlug(cleanSlug);

  if (
    normalized === "octopus-perfumes-by-harsh-beniwal" ||
    normalized === "octopus-perfume"
  ) {
    permanentRedirect("/harsh-beniwal/octopus/perfumes");
  }
  if (cleanSlug !== normalized) {
    permanentRedirect(`/brands/${normalized}`);
  }

  const brand = getBrandBySlug(cleanSlug);
  if (!brand) notFound();

  const allPerfumes = getAllPerfumeSummaries();
  const brandProducts = sortProducts(
    filterProducts(allPerfumes, { brands: [brand.slug] }),
    "featured"
  );
  const profile = buildBrandSeoProfile(brand, brandProducts);
  const brandMeta = getBrandSummaries().find((b) => b.slug === brand.slug);
  const brandTier = brandMeta?.tier || brandProducts[0]?.brandTier || "designer";

  const popularHandles = brandProducts.filter((p) => p.available).slice(0, 4);
  const newArrivalPicks = brandProducts.filter((p) => p.isNewArrival && p.available).slice(0, 4);

  const peerBrands = getBrandSummaries()
    .filter((b) => b.tier === brandTier && b.slug !== brand.slug && isIndexableBrand(b))
    .slice(0, 10);

  const schemas = buildBrandJsonLd(brand, brandProducts, profile.faqs);

  return (
    <div className="bg-white min-h-screen py-8 sm:py-12">
      {schemas.map((schemaObj, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaObj) }}
        />
      ))}

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="text-xs text-[#777777] mb-5 flex flex-wrap items-center gap-2"
        >
          <Link href="/" className="hover:text-[#242424]">
            Home
          </Link>
          <span>/</span>
          <Link href="/brands" className="hover:text-[#242424]">
            Brands
          </Link>
          <span>/</span>
          <span className="text-[#242424] font-medium">{brand.name}</span>
        </nav>

        {/* Brand Showcase Hero */}
        <header className="bg-[#F7F6F3] border border-[#E8E6E1] rounded-[12px] p-6 sm:p-9 mb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-9 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9A7953]">
              {profile.tierLabel}
              {profile.origin ? ` · ${profile.origin}` : ""}
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#242424] leading-tight">
              Buy {brand.name} Perfumes Online in India
            </h1>
            <p className="text-sm sm:text-base text-[#5C5954] max-w-3xl leading-relaxed">
              {profile.introParagraph}
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-[#5C5954]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-[#347A54]" /> Sealed &amp; Batch Verified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck size={14} className="text-[#9A7953]" /> Free Pan-India Delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#9A7953]" /> Code OCTOPUS5 (5% OFF ₹5,000+)
              </span>
            </div>

            {/* Verified House Spec Summary */}
            <div className="pt-3 flex flex-wrap gap-2 text-[11px]">
              <span className="px-2.5 py-1 rounded-[4px] bg-white border border-[#E8E6E1] text-[#242424]">
                <strong>{brandProducts.length}</strong> Editions ({profile.inStockCount} In Stock)
              </span>
              <span className="px-2.5 py-1 rounded-[4px] bg-white border border-[#E8E6E1] text-[#242424]">
                Price Range: <strong>{profile.minPriceFmt} – {profile.maxPriceFmt}</strong>
              </span>
              {profile.concentrations.length > 0 && (
                <span className="px-2.5 py-1 rounded-[4px] bg-white border border-[#E8E6E1] text-[#5C5954]">
                  Formats: {profile.concentrations.slice(0, 4).join(", ")}
                </span>
              )}
              {profile.sizes.length > 0 && (
                <span className="px-2.5 py-1 rounded-[4px] bg-white border border-[#E8E6E1] text-[#5C5954]">
                  Sizes: {profile.sizes.slice(0, 5).join(", ")}
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-3 flex justify-start lg:justify-end">
            <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-[10px] bg-white border border-[#E8E6E1] p-3 flex items-center justify-center shadow-luxury">
              <img
                src={brand.sampleImage}
                alt={`${brand.name} signature perfume bottle`}
                width={144}
                height={144}
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        </header>

        {/* Quick Highlights Bar: Popular & New Arrivals */}
        {brand.slug === "rasasi" && (
          <section className="mb-8 p-5 sm:p-6 rounded-[12px] bg-[#111118] text-white border border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A78BFA]">
                Featured Flagship Discovery Launch
              </p>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-white">
                Rasasi Hawas Series Discovery Set (5 × 5ml)
              </h2>
              <p className="text-xs sm:text-sm text-[#C7C9D1]">
                Try five Hawas Eau de Parfums side by side—For Him, Ice, Black, Fire &amp;
                Elixir—hand-decanted from sealed 100ml bottles.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/rasasi-hawas-discovery-set"
                className="px-4 py-2.5 rounded-[8px] bg-white text-[#0B0B0F] text-xs font-semibold hover:bg-[#E5E7EB]"
              >
                Explore Discovery Set · ₹1,299
              </Link>
              <Link
                href="/collections/rasasi-hawas-collection"
                className="px-4 py-2.5 rounded-[8px] border border-white/20 text-white text-xs font-semibold hover:bg-white/10"
              >
                All Hawas Editions
              </Link>
            </div>
          </section>
        )}

        {brand.slug === "french-avenue" && (
          <section className="mb-8 p-5 sm:p-6 rounded-[12px] bg-[#161411] text-[#FAF8F4] border border-[#2E2922] flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F3D39C]">
                New 2026 Sunlit Brun Release
              </p>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-white">
                French Avenue Eau De Brun 100ml Eau de Parfum
              </h2>
              <p className="text-xs sm:text-sm text-[#D4CEC3]">
                The brighter Oriental Citrus companion to Liquid Brun with bergamot, blood orange,
                cardamom, orange blossom, akigalawood &amp; dry amber.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/french-avenue-eau-de-brun"
                className="px-4 py-2.5 rounded-[8px] bg-[#C69249] text-white text-xs font-semibold hover:bg-[#B27E37]"
              >
                Explore Eau De Brun · ₹3,900
              </Link>
              <Link
                href="/products/french-avenue-liquid-brun-eau-de-parfum-for-unisex"
                className="px-4 py-2.5 rounded-[8px] border border-white/20 text-white text-xs font-semibold hover:bg-white/10"
              >
                Compare Liquid Brun
              </Link>
            </div>
          </section>
        )}

        {popularHandles.length > 0 && (
          <section className="mb-8 p-4 sm:p-5 rounded-[10px] border border-[#E8E6E1] bg-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-semibold text-[#242424]">
                Popular {brand.name} Fragrances
              </h2>
              <span className="text-xs text-[#777777]">Direct links to top stocked bottles</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {popularHandles.map((p) => (
                <Link
                  key={p.handle}
                  href={getCanonicalProductPath(p.handle)}
                  className="px-3 py-1.5 rounded-full bg-[#F7F6F3] border border-[#E8E6E1] hover:border-[#242424] text-xs font-medium text-[#242424]"
                >
                  {p.title} · {formatPriceINR(p.price)}
                </Link>
              ))}
              {newArrivalPicks.length > 0 &&
                newArrivalPicks
                  .filter((n) => !popularHandles.some((pop) => pop.handle === n.handle))
                  .slice(0, 2)
                  .map((p) => (
                    <Link
                      key={p.handle}
                      href={getCanonicalProductPath(p.handle)}
                      className="px-3 py-1.5 rounded-full bg-[#F5EFE6] border border-[#D4CFC7] hover:border-[#242424] text-xs font-medium text-[#242424]"
                    >
                      New: {p.title} · {formatPriceINR(p.price)}
                    </Link>
                  ))}
            </div>
          </section>
        )}

        {/* Filterable Brand Grid */}
        <CatalogExplorer
          products={brandProducts.map(toGridSummary)}
          hideBrandFilter={true}
          emptyTitle={`No ${brand.name} bottles match your current filters`}
        />

        {/* Brand Buyer Info & FAQs */}
        <section className="mt-14 pt-10 border-t border-[#E8E6E1] grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9A7953]">
              House Guide &amp; Authenticity
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#242424]">
              Buying Authentic {brand.name} Perfumes in India
            </h2>
            <p className="text-sm text-[#5C5954] leading-relaxed">
              Every {brand.name} unit stocked at Octopus Perfumes is delivered sealed with matching factory batch codes on the carton and glass bottle. Combine bottles for automatic tiered savings (3% off on 2 items, 5% off on 3+ items) or apply code <strong>OCTOPUS5</strong> on orders ₹5,000+ alongside damaged/faulty product exchange coverage (sourced imported bottles may take up to 90 days; refunds and general returns are not applicable).
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href={
                  brandTier === "middle-eastern"
                    ? "/collections/middle-eastern-perfumes"
                    : brandTier === "niche"
                      ? "/collections/niche-perfumes"
                      : "/collections/designer-perfumes"
                }
                className="px-3.5 py-2 rounded-[6px] border border-[#E8E6E1] bg-[#F7F6F3] hover:border-[#9A7953] text-xs font-semibold text-[#242424]"
              >
                Explore All {profile.tierLabel}s
              </Link>
              {EDITORIAL_ARTICLES.slice(0, 2).map((guide) => (
                <Link
                  key={guide.slug}
                  href={`/journal/${guide.slug}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] border border-[#E8E6E1] bg-[#F7F6F3] hover:border-[#9A7953] text-xs font-semibold text-[#242424]"
                >
                  <BookOpen size={13} className="text-[#9A7953]" />
                  <span>{guide.title}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <h3 className="font-serif text-xl font-semibold text-[#242424] mb-3">
              {brand.name} Shopping FAQs
            </h3>
            <div className="fc-accordion border-t border-[#E8E6E1]">
              {profile.faqs.map((faq, idx) => (
                <details key={idx} className="py-3">
                  <summary className="flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-[#242424] py-1 cursor-pointer">
                    <span>{faq.q}</span>
                    <ChevronDown size={14} className="text-[#777777] shrink-0" />
                  </summary>
                  <p className="pt-2 text-xs text-[#5C5954] leading-relaxed">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Peer Houses Cross-Links */}
        {peerBrands.length > 0 && (
          <section className="mt-12 pt-8 border-t border-[#E8E6E1]">
            <h2 className="font-serif text-2xl font-semibold text-[#242424] mb-4">
              Similar {profile.tierLabel}s You Might Enjoy
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {peerBrands.map((peer) => (
                <Link
                  key={peer.slug}
                  href={getCanonicalBrandPath(peer.slug)}
                  className="px-4 py-2 rounded-full border border-[#D4CFC7] bg-white hover:bg-[#1F1D1B] hover:text-white text-xs font-semibold text-[#242424] transition-colors"
                >
                  {peer.name} ({peer.count})
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
