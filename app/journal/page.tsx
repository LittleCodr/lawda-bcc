import { photoSrcSet } from "@/lib/photo-sizes";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "@/components/icons";
import { EDITORIAL_ARTICLES } from "@/lib/editorial";

export const metadata: Metadata = {
  title: "Fragrance Journal & Buying Guides India | Octopus Perfumes",
  description:
    "Read guides on perfume concentration (EDP vs EDT vs Extrait), Middle Eastern fragrance performance, Indian summer scents, oud & amber notes, and batch verification.",
  alternates: { canonical: "https://buyoctopusperfume.in/journal" },
};

export default function JournalPage() {
  return (
    <div className="bg-canvas min-h-screen py-10 sm:py-14">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-muted mb-5 flex items-center gap-2">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <span className="text-ink font-medium">Fragrance Journal</span>
        </nav>

        <header className="pb-8 border-b border-line mb-10 max-w-3xl">
          <p className="text-xs font-semibold text-brand-ink mb-1.5">
            Editorial &amp; Education
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-ink leading-tight mb-3">
            The Fragrance Journal
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Practical guides on longevity in Indian humidity, perfume oil concentrations, batch authentication, and curating versatile scent wardrobes.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {EDITORIAL_ARTICLES.map((post, i) => (
            <Link
              key={post.slug}
              href={`/journal/${post.slug}`}
              className="group bg-canvas border border-line hover:border-brand rounded-[12px] overflow-hidden shadow-luxury hover:shadow-luxury-hover transition-all flex flex-col"
            >
              <div className="aspect-[16/9] bg-surface p-6 flex items-center justify-center">
                <img
                  src={post.heroImage}
                  srcSet={photoSrcSet(post.heroImage, [480, 900])}
                  sizes="(min-width: 768px) 46vw, 88vw"
                  loading={i < 2 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : undefined}
                  alt={post.title}
                  className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center justify-between text-xs font-semibold text-brand-ink mb-2">
                  <span>{post.category}</span>
                  <span className="text-muted">
                    {post.publishedAt} · {post.readTime}
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink group-hover:text-brand-ink transition-colors leading-snug mb-2.5">
                  {post.title}
                </h2>
                <p className="text-sm text-muted leading-relaxed mb-5">
                  {post.excerpt}
                </p>
                <span className="mt-auto text-xs font-semibold text-ink inline-flex items-center gap-1.5">
                  <BookOpen size={14} className="text-brand-ink" /> Read Full Guide{" "}
                  <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

