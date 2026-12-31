"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTopLoader } from "nextjs-toploader";
import { Search, X, ArrowRight, Loader2, Tag } from "@/components/icons";
import { formatPriceINR, type ProductSummary, type BrandSummary } from "@/lib/catalog-types";
import ShimmerImage from "@/components/ShimmerImage";
import { SearchResultsSkeleton } from "@/components/Skeleton";
import { LinkPendingSpinner } from "@/components/LinkPendingIndicator";
import { searchStaticCatalog } from "@/lib/static-catalog";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const QUICK_SEARCHES = [
  { label: "Rasasi Hawas", query: "hawas" },
  { label: "Lattafa Khamrah", query: "khamrah" },
  { label: "Overlord EDP", query: "overlord" },
  { label: "Dior Sauvage", query: "sauvage" },
  { label: "Afnan 9PM", query: "9 pm" },
  { label: "Creed Aventus", query: "aventus" },
  { label: "Oud & Amber", query: "oud" },
];

export default function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const router = useRouter();
  const topLoader = useTopLoader();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductSummary[]>([]);
  const [brands, setBrands] = useState<BrandSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  // Synchronize native top-layer <dialog> state without mutating body overflow
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (val.trim().length < 2) {
      setResults([]);
      setBrands([]);
      setTotal(0);
      setLoading(false);
    }
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await searchStaticCatalog(trimmed, 8);
        if (cancelled) return;
        setResults(data.products);
        setBrands(data.brands);
        setTotal(data.total);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    topLoader.start();
    onClose();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  // Native backdrop pointer check per modern-web-guidance dialog spec
  const handleDialogClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const panel = dialog.firstElementChild;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const outside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (outside) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={handleDialogClick}
      aria-label="Search Octopus Perfumes catalog"
      className="fc-dialog w-full max-w-3xl px-4 sm:px-6 py-8 sm:py-14 items-start"
    >
      <div className="bg-canvas rounded-[12px] border border-line shadow-2xl overflow-hidden w-full">
        {/* Search Header */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 px-4 sm:px-6 py-4 border-b border-line bg-surface"
        >
          <Search size={18} className="text-muted shrink-0" />
          <label htmlFor="global-perfume-search" className="sr-only">
            Search perfumes, brands, notes, or concentrations
          </label>
          <input
            id="global-perfume-search"
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Search by perfume, house (Lattafa, Dior, Creed), note (oud, vanilla)..."
            className="flex-1 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none"
          />
          {loading && <Loader2 size={17} className="animate-spin text-brand-ink" />}
          {query && (
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              className="text-xs font-medium text-muted hover:text-ink px-2 py-1 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-2 rounded-full hover:bg-canvas border border-transparent hover:border-line text-ink transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </form>

        {/* Body */}
        <div className="max-h-[70vh] overflow-y-auto p-4 sm:p-6">
          {query.trim().length < 2 ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-muted mb-3">
                  Trending Queries
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_SEARCHES.map((item) => (
                    <button
                      key={item.query}
                      type="button"
                      onClick={() => setQuery(item.query)}
                      className="px-3.5 py-1.5 rounded-full bg-surface hover:bg-night hover:text-white border border-line text-xs font-medium text-ink transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted mb-3">
                  Popular Collections
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-sm">
                  {[
                    { label: "Middle Eastern Houses", href: "/collections/middle-eastern-perfumes" },
                    { label: "Designer Classics", href: "/collections/designer-perfumes" },
                    { label: "Niche Perfumery", href: "/collections/niche-perfumes" },
                    { label: "Miniatures & Samples", href: "/collections/miniatures" },
                    { label: "Under ₹1,500", href: "/collections/under-1500" },
                    { label: "Octopus Perfume", href: "/harsh-beniwal/octopus/perfumes" },
                  ].map((col) => (
                    <Link
                      key={col.href}
                      href={col.href}
                      onClick={onClose}
                      className="px-3.5 py-2.5 rounded-[8px] border border-line bg-canvas hover:border-brand text-ink font-medium flex items-center justify-between transition-colors"
                    >
                      <span className="truncate">{col.label}</span>
                      <ArrowRight size={13} className="text-brand-ink shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Brand Matches */}
              {brands.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted mb-2.5">
                    Matching Houses
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {brands.map((b) => (
                      <Link
                        key={b.slug}
                        href={`/brands/${b.slug}`}
                        onClick={onClose}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[6px] border border-line-strong bg-surface hover:bg-night hover:text-white text-xs font-semibold text-ink transition-colors"
                      >
                        <Tag size={12} />
                        {b.name}
                        <span className="opacity-65 font-normal">({b.count})</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Product Matches */}
              {loading ? (
                <SearchResultsSkeleton rows={5} />
              ) : results.length > 0 ? (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs font-semibold text-muted">
                      Perfumes ({total} {total === 1 ? "match" : "matches"})
                    </p>
                    <Link
                      href={`/search?q=${encodeURIComponent(query.trim())}`}
                      onClick={onClose}
                      className="text-xs font-semibold text-brand-ink hover:text-ink inline-flex items-center gap-1"
                    >
                      View all {total} results <ArrowRight size={13} />
                    </Link>
                  </div>

                  <div className="divide-y divide-line border border-line rounded-[8px] overflow-hidden">
                    {results.map((item) => (
                      <Link
                        key={item.id}
                        href={`/products/${item.handle}`}
                        onClick={onClose}
                        className="flex items-center gap-3.5 p-3 hover:bg-surface transition-colors"
                      >
                        <div className="w-14 h-14 rounded-[6px] bg-surface border border-line p-1.5 shrink-0 flex items-center justify-center">
                          <ShimmerImage sizes="96px"
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-muted truncate">
                            {item.brand} · {item.primarySize}
                          </p>
                          <p className="text-sm font-medium text-ink truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-muted truncate">
                            {item.concentration} · {item.gender}
                          </p>
                        </div>
                        <div className="text-right shrink-0 flex items-center gap-2">
                          <div>
                            <p className="text-sm font-bold text-ink tabular-nums">
                              {formatPriceINR(item.price)}
                            </p>
                            {item.compareAtPrice && item.compareAtPrice > item.price && (
                              <p className="text-xs text-muted line-through tabular-nums">
                                {formatPriceINR(item.compareAtPrice)}
                              </p>
                            )}
                          </div>
                          <LinkPendingSpinner size={13} className="text-brand-ink" />
                        </div>
                      </Link>
                    ))}
                  </div>

                  {total > results.length && (
                    <div className="mt-4">
                      <Link
                        href={`/search?q=${encodeURIComponent(query.trim())}`}
                        onClick={onClose}
                        className="w-full btn-luxury-primary py-3 text-xs"
                      >
                        Explore All {total} Results for &ldquo;{query.trim()}&rdquo;
                      </Link>
                    </div>
                  )}
                </div>
              ) : !loading ? (
                <div className="text-center py-10">
                  <p className="font-display text-xl text-ink mb-1.5">
                    No bottles matched &ldquo;{query.trim()}&rdquo;
                  </p>
                  <p className="text-xs text-muted mb-5">
                    Try searching a house like Lattafa, Dior, Rasasi, or browse our full collection.
                  </p>
                  <Link
                    href="/collections/all"
                    onClick={onClose}
                    className="btn-luxury-secondary text-xs"
                  >
                    Browse All Fragrances
                  </Link>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
