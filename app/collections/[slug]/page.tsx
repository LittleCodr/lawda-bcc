import type { Metadata } from "next";
import Link from "@/components/HoverLink";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronDown, BookOpen } from "@/components/icons";
import {
  formatPriceINR,
  getAllCollectionSlugs,
  getAllPerfumeSummaries,
  getAllProducts,
  getBrandSummaries,
  getCollectionDefinition,
  getFacetCounts,
  filterProducts,
  sortProducts,
  toGridSummary,
  toProductSummary,
} from "@/lib/catalog";
import { EDITORIAL_ARTICLES } from "@/lib/editorial";
import {
  CANONICAL_ORIGIN,
  COLLECTION_CONSOLIDATION_REDIRECTS,
  getCanonicalBrandPath,
  getCanonicalProductPath,
  getCanonicalProductUrl,
  isLegacyNonIndexableCollection,
  toAbsoluteAssetUrl,
} from "@/lib/seo";
import collectionsRaw from "@/lib/data/collections.json";
import { rakhiConfig } from "@/app/collections/[slug]/rakhi-config";
import CatalogExplorer from "@/components/CatalogExplorer";

interface RawCollection {
  handle: string;
  title: string;
  description?: string;
}

// Pure Static Site Generation (SSG) - Serves 100% from Vercel Global Edge CDN with zero ISR cost
export const dynamicParams = false;
export const revalidate = false;

const COLLECTION_CTR_OVERRIDES: Record<
  string,
  { title: string; description: string }
> = {
  perfumes: {
    title: "Buy Original Perfumes in India, 16,400+ Bottles | Octopus Perfumes",
    description:
      "Shop 16,400+ authentic Designer, Middle Eastern & Niche perfumes online in India from ₹399. Dior, Lattafa, Rasasi, Creed, Prada & Octopus EDPs with free India delivery.",
  },
  all: {
    title: "All Original Perfumes in India | Octopus Perfumes",
    description:
      "Browse India's largest catalogue of 16,400+ factory-sealed original perfumes across 430+ houses. Filter by brand, notes, size, and budget with free pan-India shipping.",
  },
  men: {
    title: "Men's Perfumes: Buy Original Online in India | Octopus Perfumes",
    description:
      "Shop original perfumes for men in India — fresh aquatics, office woods, oud extraits & evening classics from Dior, Armani, Prada, Rasasi Hawas, Armaf, Afnan & Octopus Overlord.",
  },
  women: {
    title: "Women's Perfumes: Buy Original Online in India | Octopus Perfumes",
    description:
      "Explore authentic perfumes for women in India — rose, jasmine, vanilla, fruity chypres & designer icons from Lancôme, Burberry, Carolina Herrera, Prada & Octopus Darling.",
  },
  unisex: {
    title: "Unisex Perfumes: Buy Original Online in India | Octopus Perfumes",
    description:
      "Discover original unisex fragrances in India spanning citrus teas, saffron-amber, sandalwood & agarwood oud. Sealed factory bottles with free express India shipping.",
  },
  "middle-eastern-perfumes": {
    title: "Middle Eastern & Arabic Perfumes in India | Octopus Perfumes",
    description:
      "Shop 3,700+ authentic UAE & Arabic perfumes across 73 houses in India — Lattafa, Rasasi Hawas, Armaf CDNIM, Ahmed Al Maghribi (authorized certificate), Afnan & French Avenue. Sealed batch-coded stock with free India delivery.",
  },
  "designer-perfumes": {
    title: "Original Designer Perfumes in India | Octopus Perfumes",
    description:
      "Explore 100% genuine factory-sealed designer perfumes in India including Christian Dior, Giorgio Armani, Emporio Armani (AJIO Luxe certificate), Prada, Hugo Boss, Versace & Yves Saint Laurent.",
  },
  "niche-perfumes": {
    title: "Niche Perfumes in India: Creed, Amouage, Xerjoff | Octopus Perfumes",
    description:
      "Shop original niche & haute parfumerie full bottles and official vials in India — Creed, Parfums de Marly, Amouage, Nishane, Xerjoff, MFK & Byredo with free express shipping.",
  },
  "under-2000": {
    title: "Best Original Perfumes Under ₹2,000 in India | Octopus Perfumes",
    description:
      "Shop long-lasting original perfumes under ₹2,000 in India: Rasasi Fattan (₹1,400), Lattafa Najdia (₹1,800), Ajmal Kuro (₹2,000) & Octopus Perfume 50ML EDPs from ₹799.",
  },
  "men-under-2000": {
    title: "Best Men's Perfumes Under ₹2,000 in India | Octopus Perfumes",
    description:
      "Discover original long-lasting men's fragrances under ₹2,000 in India — Rasasi Fattan, Lattafa Najdia, Ajmal Kuro & Octopus Overlord 50ML EDP with free pan-India shipping.",
  },
  "under-5000": {
    title: "Best Original Perfumes Under ₹5,000 in India | Octopus Perfumes",
    description:
      "Shop authentic long-lasting perfumes under ₹5,000 in India: Rasasi Hawas (₹3,000), Hawas Ice (₹3,300), Lattafa Khamrah Qahwa (₹3,590), Ahmed Al Maghribi Kaaf (₹2,500) & French Avenue Eau De Brun (₹3,900).",
  },
  "men-under-5000": {
    title: "Best Men's Perfumes Under ₹5,000 in India | Octopus Perfumes",
    description:
      "Compare India's top-performing men's perfumes under ₹5,000 from Rasasi, Lattafa, Armaf, Afnan, Ahmed Al Maghribi & designer houses. 100% original sealed stock.",
  },
  miniatures: {
    title: "Perfume Miniatures, Samples & Vials in India | Octopus Perfumes",
    description:
      "Test original 1ml–15ml official perfume vials, miniatures & discovery sets in India across Creed, Dior, Amouage, Tom Ford & UAE houses before buying full bottles.",
  },
  "gift-sets": {
    title: "Perfume Gift Sets in India | Octopus Perfumes",
    description:
      "Shop boxed original perfume gift sets and travel spray coffrets for men, women & weddings in India with free express delivery and damaged/faulty exchange coverage.",
  },
  bestsellers: {
    title: "Bestselling Perfumes in India | Octopus Perfumes",
    description:
      "Browse top-selling original perfumes in India — Octopus Overlord & Somersault, Rasasi Hawas Ice, Lattafa Khamrah, Dior Sauvage & Prada classics.",
  },
};

export async function generateStaticParams() {
  const brandSlugs = new Set(getBrandSummaries().map((b) => b.slug));
  return getAllCollectionSlugs()
    .filter((slug) => {
      const clean = slug.toLowerCase().trim();
      if (COLLECTION_CONSOLIDATION_REDIRECTS[clean]) return false;
      const strippedBrand = clean.replace(/-perfumes$/, "").replace(/^perfumes-/, "");
      const matchesBrand = brandSlugs.has(clean) || brandSlugs.has(strippedBrand);
      if (matchesBrand && !isLegacyNonIndexableCollection(clean)) return false;
      return true;
    })
    .map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const clean = slug.toLowerCase().trim();
  const redirectTarget = COLLECTION_CONSOLIDATION_REDIRECTS[clean];
  const strippedBrand = clean.replace(/-perfumes$/, "").replace(/^perfumes-/, "");
  const matchedBrand =
    !redirectTarget && !isLegacyNonIndexableCollection(clean)
      ? getBrandSummaries().find((b) => b.slug === clean || b.slug === strippedBrand)
      : undefined;
  const canonicalUrl = redirectTarget
    ? `${CANONICAL_ORIGIN}${redirectTarget}`
    : matchedBrand
      ? `${CANONICAL_ORIGIN}${getCanonicalBrandPath(matchedBrand.slug)}`
      : `${CANONICAL_ORIGIN}/collections/${slug}`;

  const def = getCollectionDefinition(slug);
  if (def) {
    const ctrOverride = COLLECTION_CTR_OVERRIDES[clean];
    const title = ctrOverride?.title || `${def.title} | Octopus Perfumes India`;
    const description = ctrOverride?.description || def.seoDescription;
    const cover = filterProducts(getAllPerfumeSummaries(), def.filters).find((p) => p.available && p.image);
    const images = cover ? [{ url: toAbsoluteAssetUrl(cover.image), alt: cover.title }] : undefined;

    return {
      title,
      description,
      alternates: { canonical: canonicalUrl },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: "Octopus Perfumes",
        locale: "en_IN",
        type: "website",
        images,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images,
      },
    };
  }
  const rk = rakhiConfig[slug];
  if (rk) {
    return {
      title: rk.title,
      description: rk.description,
      robots: { index: false, follow: true },
      alternates: { canonical: canonicalUrl },
    };
  }
  const legacyCol = (collectionsRaw as RawCollection[]).find((c) => c.handle === slug);
  if (legacyCol) {
    return {
      title: `${legacyCol.title} | Octopus Perfumes India`,
      description:
        legacyCol.description ||
        `Browse authentic fragrances in ${legacyCol.title} at Octopus Perfumes India.`,
      robots: { index: false, follow: true },
      alternates: { canonical: canonicalUrl },
    };
  }
  return {
    title: "Collection Not Found | Octopus Perfumes",
    robots: { index: false, follow: false },
  };
}

const RELATED_DISCOVERY_LINKS = [
  { label: "All Perfumes", href: "/collections/all" },
  { label: "Bestsellers", href: "/collections/bestsellers" },
  { label: "Middle Eastern", href: "/collections/middle-eastern-perfumes" },
  { label: "Designer Houses", href: "/collections/designer-perfumes" },
  { label: "Haute Niche", href: "/collections/niche-perfumes" },
  { label: "Under ₹2,000", href: "/collections/under-2000" },
  { label: "Under ₹5,000", href: "/collections/under-5000" },
  { label: "For Men", href: "/collections/men" },
  { label: "For Women", href: "/collections/women" },
  { label: "Unisex", href: "/collections/unisex" },
  { label: "Miniatures & Vials", href: "/collections/miniatures" },
  { label: "Gift Sets", href: "/collections/gift-sets" },
];

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const clean = slug.toLowerCase().trim();

  if (COLLECTION_CONSOLIDATION_REDIRECTS[clean]) {
    permanentRedirect(COLLECTION_CONSOLIDATION_REDIRECTS[clean]);
  }

  // Consolidate any exact-brand collection URL (/collections/{brand}) onto canonical /brands/{brand}
  const strippedBrand = clean.replace(/-perfumes$/, "").replace(/^perfumes-/, "");
  const matchedBrand = getBrandSummaries().find(
    (b) => b.slug === clean || b.slug === strippedBrand
  );
  if (matchedBrand && !isLegacyNonIndexableCollection(clean)) {
    permanentRedirect(getCanonicalBrandPath(matchedBrand.slug));
  }

  const def = getCollectionDefinition(slug);

  if (def) {
    const allPerfumes = getAllPerfumeSummaries();
    let scoped = filterProducts(allPerfumes, def.filters);
    if (slug === "bestsellers") {
      scoped = scoped.filter((p) => p.isBestseller || p.isFlagship || p.discountPct >= 30);
    }

    const useServerPagination = scoped.length > 96;
    const sortedScoped = useServerPagination
      ? sortProducts(scoped, def.filters.sort || "featured")
      : scoped;
    const explorerProducts = (useServerPagination ? sortedScoped.slice(0, 48) : scoped).map(
      toGridSummary
    );
    const serverFacets = useServerPagination ? getFacetCounts(scoped) : undefined;

    const brandCountMap = new Map<string, { name: string; slug: string; count: number }>();
    let minScopedPrice = Infinity;
    for (const item of scoped) {
      if (item.price > 0 && item.price < minScopedPrice) minScopedPrice = item.price;
      const existing = brandCountMap.get(item.brandSlug);
      if (existing) existing.count += 1;
      else brandCountMap.set(item.brandSlug, { name: item.brand, slug: item.brandSlug, count: 1 });
    }
    const topScopedBrands = Array.from(brandCountMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    const startingPriceINR = Number.isFinite(minScopedPrice) ? Math.round(minScopedPrice) : null;

    const baseUrl = CANONICAL_ORIGIN;

    const collectionSchema = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: def.title,
      description: def.seoDescription,
      url: `${baseUrl}/collections/${slug}`,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: scoped.length,
        itemListElement: sortedScoped.slice(0, 24).map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          url: getCanonicalProductUrl(p.handle),
          name: p.title,
        })),
      },
    };

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
        {
          "@type": "ListItem",
          position: 2,
          name: "Collections",
          item: `${baseUrl}/collections/all`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: def.title,
          item: `${baseUrl}/collections/${slug}`,
        },
      ],
    };

    const faqSchema =
      def.faqs && def.faqs.length > 0
        ? {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: def.faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }
        : null;

    return (
      <div className="bg-canvas min-h-screen py-8 sm:py-12">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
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

        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-muted mb-5 flex flex-wrap items-center gap-2"
          >
            <Link href="/" className="hover:text-ink">
              Home
            </Link>
            <span>/</span>
            <Link href="/collections/all" className="hover:text-ink">
              Collections
            </Link>
            <span>/</span>
            <span className="text-ink font-medium">{def.title}</span>
          </nav>

          <header className="bg-surface border border-line rounded-[12px] p-6 sm:p-8 mb-6">
            <p className="text-xs font-semibold text-brand-ink mb-1.5">
              {def.eyebrow}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-ink leading-tight mb-3">
              {def.title}
            </h1>
            <p className="text-sm sm:text-base text-muted max-w-3xl leading-relaxed">
              {def.description}{" "}
              <strong className="text-ink">
                ({scoped.length.toLocaleString("en-IN")} stocked fragrances
                {startingPriceINR ? ` starting at ₹${startingPriceINR.toLocaleString("en-IN")}` : ""})
              </strong>
            </p>

            {topScopedBrands.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <span className="font-semibold text-ink">Stocked houses:</span>
                {topScopedBrands.map((b, i) => (
                  <span key={b.slug} className="inline-flex items-center">
                    <Link
                      href={getCanonicalBrandPath(b.slug)}
                      className="underline decoration-line-strong underline-offset-2 hover:text-brand-ink"
                    >
                      {b.name} ({b.count})
                    </Link>
                    {i < topScopedBrands.length - 1 && <span className="mx-1.5 text-muted">·</span>}
                  </span>
                ))}
              </div>
            )}

            {/* Quick Collection Discovery Strip */}
            <div className="mt-5 pt-4 border-t border-line flex flex-wrap gap-2">
              {RELATED_DISCOVERY_LINKS.map((item) => {
                const isCurrent = item.href === `/collections/${slug}`;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      isCurrent
                        ? "bg-night text-white"
                        : "bg-canvas border border-line text-body hover:border-ink"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </header>

          <CatalogExplorer
            products={explorerProducts}
            initialFilters={def.filters.sort ? { sort: def.filters.sort } : {}}
            collectionBaseFilters={def.filters}
            totalCount={useServerPagination ? scoped.length : undefined}
            serverFacets={serverFacets}
            serverCollectionSlug={useServerPagination ? slug : undefined}
          />

          {/* Server-Rendered Top Comparison Table (AEO / GEO + Immediate Crawlable Product Links) */}
          {scoped.length > 0 && (
            <section className="mt-12 border border-line rounded-[12px] overflow-hidden bg-canvas">
              <div className="bg-surface px-5 py-4 border-b border-line flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-brand-ink">
                    Quick Comparison · {def.title}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink">
                    Top Featured Fragrances in {def.title}
                  </h2>
                </div>
                <span className="text-xs text-muted">
                  All India Taxes Included · Free Express Shipping
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[640px]">
                  <thead className="bg-surface text-muted border-b border-line">
                    <tr>
                      <th className="px-4 py-3">Fragrance</th>
                      <th className="px-4 py-3">House</th>
                      <th className="px-4 py-3">Strength &amp; Size</th>
                      <th className="px-4 py-3">Profile / Family</th>
                      <th className="px-4 py-3 text-right">Price (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {scoped.slice(0, 8).map((item) => (
                      <tr key={item.id} className="hover:bg-surface">
                        <td className="px-4 py-3 font-semibold text-ink">
                          <Link
                            href={getCanonicalProductPath(item.handle)}
                            className="hover:text-brand-ink underline decoration-[#E0DCD5] underline-offset-2"
                          >
                            {item.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-muted">
                          <Link href={getCanonicalBrandPath(item.brandSlug)} className="hover:text-ink">
                            {item.brand}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-muted">
                          {item.concentrationShort || item.concentration} · {item.primarySize}
                        </td>
                        <td className="px-4 py-3 text-muted">
                          {item.families.slice(0, 2).join(", ")} ({item.gender})
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-ink tabular-nums whitespace-nowrap">
                          {formatPriceINR(item.price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Editorial SEO & Collection FAQs */}
          <section className="mt-14 pt-10 border-t border-line grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold text-brand-ink">
                Collector Notes &amp; Authenticity
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                Shopping {def.title} in India
              </h2>
              <p className="text-sm text-muted leading-relaxed">
                {def.seoDescription} Every listing reflects live stocked bottles with original cellophane packaging and matching batch numbers. Combine 2 bottles for an automatic 3% multi-item discount, 3+ items for 5% OFF, or apply prepaid checkout code <strong>OCTOPUS5</strong> for 5% OFF on orders of ₹5,000+.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                {EDITORIAL_ARTICLES.slice(0, 2).map((guide) => (
                  <Link
                    key={guide.slug}
                    href={`/journal/${guide.slug}`}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[6px] border border-line bg-surface hover:border-brand text-xs font-semibold text-ink"
                  >
                    <BookOpen size={13} className="text-brand-ink" />
                    <span>{guide.title}</span>
                  </Link>
                ))}
              </div>
            </div>

            {def.faqs && def.faqs.length > 0 && (
              <div className="lg:col-span-5">
                <h3 className="font-display text-xl font-semibold text-ink mb-3">
                  Collection FAQs
                </h3>
                <div className="fc-accordion border-t border-line">
                  {def.faqs.map((faq, idx) => (
                    <details key={idx} className="py-3">
                      <summary className="flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-ink py-1">
                        <span>{faq.q}</span>
                        <ChevronDown size={14} className="text-muted shrink-0" />
                      </summary>
                      <p className="pt-2 text-xs text-muted leading-relaxed">
                        {faq.a}
                      </p>
                    </details>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  // Fallback for preserved legacy collections.json / Rakhi keepsake SEO routes
  const rk = rakhiConfig[slug];
  const legacyCol = (collectionsRaw as RawCollection[]).find((c) => c.handle === slug);
  if (!rk && !legacyCol) {
    notFound();
  }

  const allRaw = getAllProducts(true);
  const title = rk?.title || legacyCol?.title || slug.replace(/-/g, " ");
  const description =
    rk?.description ||
    legacyCol?.description ||
    `Curated items in ${title}.`;

  const cleanSlugTokens = slug
    .replace(/-/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const legacyMatches = allRaw
    .filter((p) => {
      if (rk) return !p.isPerfume;
      const hay = `${p.title} ${p.brand} ${p.tags.join(" ")} ${p.productType}`.toLowerCase();
      return cleanSlugTokens.some((t) => hay.includes(t));
    })
    .slice(0, 120)
    .map(toProductSummary);

  const fallbackList =
    legacyMatches.length > 0 ? legacyMatches : getAllPerfumeSummaries().slice(0, 48);

  return (
    <div className="bg-canvas min-h-screen py-8 sm:py-12">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-muted mb-5 flex items-center gap-2">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <span className="text-ink font-medium capitalize">{title}</span>
        </nav>

        <header className="bg-surface border border-line rounded-[12px] p-6 sm:p-8 mb-8">
          <p className="text-xs font-semibold text-brand-ink mb-1.5">
            Curated Edit
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-ink leading-tight mb-3">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-muted max-w-3xl leading-relaxed">
            {description}
          </p>
        </header>

        <CatalogExplorer products={fallbackList} />
      </div>
    </div>
  );
}
