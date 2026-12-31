import { photoSrcSet } from "@/lib/photo-sizes";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronDown } from "@/components/icons";
import { EDITORIAL_ARTICLES, getArticleBySlug } from "@/lib/editorial";
import { getProductByHandle, toGridSummary, toProductSummary } from "@/lib/catalog";
import ProductCard from "@/components/ProductCard";

export async function generateStaticParams() {
  return EDITORIAL_ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return { title: "Article Not Found | Octopus Perfumes" };

  return {
    title: `${article.title} | Octopus Fragrance Journal`,
    description: article.excerpt,
    alternates: { canonical: `https://buyoctopusperfume.in/journal/${article.slug}` },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: "article",
      url: `https://buyoctopusperfume.in/journal/${article.slug}`,
    },
  };
}

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  const featuredProducts = article.featuredHandles
    .map((h) => getProductByHandle(h))
    .filter((p): p is NonNullable<typeof p> => p !== null)
    .map((p) => toGridSummary(toProductSummary(p)));

  const relatedArticles = EDITORIAL_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);
  const baseUrl = "https://buyoctopusperfume.in";

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.datePublishedISO || "2026-12-15",
    dateModified: article.dateModifiedISO || "2026-12-15",
    image: article.heroImage.startsWith("http")
      ? article.heroImage
      : `${baseUrl}${article.heroImage}`,
    author: {
      "@type": "Organization",
      name: "Octopus Fragrance Editorial Desk",
      url: `${baseUrl}/pages/about-us`,
    },
    publisher: {
      "@type": "Organization",
      name: "Octopus Perfumes India",
      url: baseUrl,
    },
    mainEntityOfPage: `${baseUrl}/journal/${article.slug}`,
  };

  const faqSchema =
    article.faqs && article.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: article.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.a,
            },
          })),
        }
      : null;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Journal", item: `${baseUrl}/journal` },
      {
        "@type": "ListItem",
        position: 3,
        name: article.title,
        item: `${baseUrl}/journal/${article.slug}`,
      },
    ],
  };

  return (
    <article className="bg-canvas min-h-screen py-10 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-muted mb-6 flex items-center gap-2">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <Link href="/journal" className="hover:text-ink">
            Journal
          </Link>
          <span>/</span>
          <span className="text-ink font-medium truncate">{article.title}</span>
        </nav>

        <header className="space-y-4 mb-8">
          <p className="text-xs font-semibold text-brand-ink">
            {article.category} · {article.publishedAt} · {article.readTime}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-ink leading-[1.1]">
            {article.title}
          </h1>
          <p className="text-base sm:text-lg text-muted leading-relaxed">
            {article.excerpt}
          </p>
          <p className="text-xs text-muted">
            By <strong className="text-ink">Octopus Fragrance Editorial Desk</strong>
          </p>
        </header>

        <div className="aspect-[16/9] bg-surface border border-line rounded-[12px] p-6 mb-10 flex items-center justify-center">
          <img
            src={article.heroImage}
            srcSet={photoSrcSet(article.heroImage, [480, 900])}
            sizes="(min-width: 900px) 800px, 88vw"
            fetchPriority="high"
            alt={article.title}
            className="w-full h-full object-contain"
          />
        </div>

        {article.quickAnswer && (
          <div className="mb-10 rounded-[10px] border border-[#E5D3B3] bg-surface p-5 sm:p-6">
            <p className="text-xs font-semibold text-brand-ink mb-1.5">
              Quick Summary (2026)
            </p>
            <p className="text-sm sm:text-[15px] text-ink leading-relaxed mb-0">
              {article.quickAnswer}
            </p>
          </div>
        )}

        <div className="space-y-8 border-b border-line pb-10">
          {article.comparisonTable && (
            <section className="space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                {article.comparisonTable.heading}
              </h2>
              <div className="overflow-x-auto rounded-[10px] border border-line">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-surface border-b border-line">
                      {article.comparisonTable.columns.map((col) => (
                        <th key={col} className="px-4 py-3 font-semibold text-ink">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {article.comparisonTable.rows.map((row, idx) => (
                      <tr key={idx} className="border-b border-[#F0EEE9] last:border-b-0">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-4 py-3 ${
                              cIdx === 0 ? "font-semibold text-ink" : "text-muted"
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {article.sections.map((sec) => (
            <section key={sec.heading} className="space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                {sec.heading}
              </h2>
              {sec.paragraphs.map((p, i) => (
                <p key={i} className="text-[15px] text-body leading-[1.8]">
                  {p}
                </p>
              ))}
            </section>
          ))}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              href={article.relatedCollectionHref}
              className="btn-luxury-primary px-6 py-3.5 text-xs"
            >
              <span>{article.relatedCollectionLabel}</span>
              <ArrowRight size={14} />
            </Link>
            {article.relatedBrands?.map((b) => (
              <Link
                key={b.href}
                href={b.href}
                className="px-4 py-2.5 rounded-[6px] border border-line-strong bg-canvas hover:border-ink text-xs font-semibold text-ink"
              >
                {b.label}
              </Link>
            ))}
          </div>
        </div>

        {featuredProducts.length > 0 && (
          <section className="pt-10 pb-10 border-b border-line">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink mb-6">
              Mentioned Fragrances
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
              {featuredProducts.map((p, idx) => (
                <ProductCard key={p.id} product={p} index={idx} />
              ))}
            </div>
          </section>
        )}

        {article.faqs && article.faqs.length > 0 && (
          <section className="pt-10 pb-10 border-b border-line">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink mb-5">
              Frequently Asked Questions
            </h2>
            <div className="fc-accordion border-t border-line">
              {article.faqs.map((faq, idx) => (
                <details key={idx} className="py-3.5" open={idx === 0}>
                  <summary className="flex items-center justify-between gap-3 text-sm sm:text-base font-semibold text-ink py-1 cursor-pointer">
                    <span>{faq.q}</span>
                    <ChevronDown size={15} className="text-muted shrink-0" />
                  </summary>
                  <p className="pt-2 text-sm text-muted leading-relaxed">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {relatedArticles.length > 0 && (
          <section className="pt-10">
            <h2 className="font-display text-2xl font-semibold text-ink mb-5">
              Continue Reading
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedArticles.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/journal/${rel.slug}`}
                  className="p-4 rounded-[8px] border border-line bg-surface hover:border-brand transition-colors flex flex-col justify-between"
                >
                  <div>
                    <span className="text-xs font-semibold text-brand-ink">
                      {rel.category}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-ink mt-1">
                      {rel.title}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-ink mt-3 inline-flex items-center gap-1">
                    Read Guide <ArrowRight size={12} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
