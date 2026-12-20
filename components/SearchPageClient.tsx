"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import CatalogExplorer from "@/components/CatalogExplorer";
import type { FacetCounts, ProductSummary } from "@/lib/catalog-types";
import { computeStaticFacetCounts, loadStaticCatalog } from "@/lib/static-catalog";

export default function SearchPageClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = (searchParams.get("q") || "").trim();

  const [inputVal, setInputVal] = useState(query);
  const [loading, setLoading] = useState(true);
  const [matchedProducts, setMatchedProducts] = useState<ProductSummary[]>([]);
  const [facets, setFacets] = useState<FacetCounts | undefined>(undefined);
  const [matchingBrands, setMatchingBrands] = useState<
    Array<{ name: string; slug: string; count: number }>
  >([]);

  useEffect(() => {
    setInputVal(query);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadStaticCatalog()
      .then((catalog) => {
        if (cancelled) return;
        const qLower = query.toLowerCase();
        const tokens = qLower.split(/\s+/).filter(Boolean);
        const brandMap = new Map<string, { name: string; slug: string; count: number }>();

        const matched = qLower
          ? catalog.filter((p) => {
              if (p.brand.toLowerCase().includes(qLower)) {
                const ex = brandMap.get(p.brandSlug);
                if (ex) ex.count += 1;
                else brandMap.set(p.brandSlug, { name: p.brand, slug: p.brandSlug, count: 1 });
              }
              const hay = `${p.title} ${p.brand} ${p.concentration} ${p.gender} ${p.families.join(" ")}`.toLowerCase();
              return tokens.every((t) => hay.includes(t));
            })
          : catalog;

        const brands = Array.from(brandMap.values())
          .sort((a, b) => b.count - a.count)
          .slice(0, 6);

        setMatchedProducts(matched);
        setMatchingBrands(brands);
        setFacets(matched.length > 400 ? computeStaticFacetCounts(matched) : undefined);
      })
      .catch(() => {
        if (!cancelled) setMatchedProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputVal.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  return (
    <div className="bg-white min-h-screen py-8 sm:py-12">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#F7F6F3] border border-[#E8E6E1] rounded-[10px] p-6 sm:p-8 mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9A7953] mb-1.5">
            Catalog Search
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#242424] mb-4">
            {query ? `Results for "${query}"` : "Search All Fragrances"}
          </h1>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-2xl">
            <label htmlFor="page-search-input" className="sr-only">
              Search fragrances
            </label>
            <input
              id="page-search-input"
              name="q"
              type="search"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Try 'Hawas Ice', 'Khamrah', 'Oud', 'Dior Sauvage', 'Vanilla'..."
              className="flex-1 fc-input px-4 py-2.5 text-sm"
            />
            <button type="submit" className="btn-luxury-primary px-6 py-2.5 text-xs shrink-0">
              Search Catalog
            </button>
          </form>

          {matchingBrands.length > 0 && (
            <div className="mt-5 pt-4 border-t border-[#E8E6E1] flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#5C5954] mr-1">
                Matching Houses:
              </span>
              {matchingBrands.map((b) => (
                <Link
                  key={b.slug}
                  href={`/brands/${b.slug}`}
                  className="px-3 py-1 rounded-full bg-white border border-[#D4CFC7] hover:border-[#242424] text-xs font-semibold text-[#242424]"
                >
                  {b.name} ({b.count})
                </Link>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-[#777777]">
            Loading catalog index...
          </div>
        ) : (
          <CatalogExplorer
            key={`${query}:${matchedProducts.length}`}
            products={matchedProducts}
            serverFacets={facets}
            emptyTitle={query ? `No perfumes matched "${query}"` : "No perfumes found"}
            emptyDescription="Try searching a single brand name (Lattafa, Rasasi, Creed, Dior), concentration (EDP, Extrait), or browse one of our curated collections."
          />
        )}
      </div>
    </div>
  );
}
