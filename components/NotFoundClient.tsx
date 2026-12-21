"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import type { EnrichedProduct, ProductSummary } from "@/lib/catalog-types";
import { loadFullProductByHandle } from "@/lib/static-catalog";
import ProductUI from "@/app/products/[slug]/ProductUI";

const PATH_REDIRECTS: Record<string, string> = {
  "/collections/harsh-beniwal": "/harsh-beniwal/octopus/perfumes",
  "/collections/octopus-perfumes": "/harsh-beniwal/octopus/perfumes",
  "/collections/best-sellers": "/collections/bestsellers",
  "/collections/the-bestsellers-of-all-time": "/collections/bestsellers",
  "/collections/men-collection": "/collections/men",
  "/collections/best-for-men": "/collections/men",
  "/collections/women-collection": "/collections/women",
  "/collections/designer": "/collections/designer-perfumes",
  "/brands/bvlagri": "/brands/bvlgari",
  "/brands/octopus-perfume": "/harsh-beniwal/octopus/perfumes",
  "/brands/octopus-perfumes-by-harsh-beniwal": "/harsh-beniwal/octopus/perfumes",
};

interface ResolvedProductBundle {
  product: EnrichedProduct;
  summary: ProductSummary;
  similarProducts: ProductSummary[];
  sameBrandProducts: ProductSummary[];
}

export default function NotFoundClient() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [resolved, setResolved] = useState<ResolvedProductBundle | null>(null);

  useEffect(() => {
    const rawPath = window.location.pathname.replace(/\/+$/, "") || "/";
    const lowerPath = rawPath.toLowerCase();

    if (PATH_REDIRECTS[lowerPath]) {
      router.replace(PATH_REDIRECTS[lowerPath]);
      return;
    }

    const productMatch = lowerPath.match(/^\/products\/([^/]+)$/);
    if (!productMatch) {
      setChecking(false);
      return;
    }

    const handle = decodeURIComponent(productMatch[1]);
    loadFullProductByHandle(handle)
      .then((bundle) => {
        setResolved(bundle);
      })
      .catch(() => {
        setResolved(null);
      })
      .finally(() => {
        setChecking(false);
      });
  }, [router]);

  if (checking) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh] bg-stone-50 px-6 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#9A7953] mb-3" />
        <p className="text-xs tracking-[0.2em] uppercase text-stone-500">
          Loading Fragrance Details...
        </p>
      </div>
    );
  }

  if (resolved) {
    return (
      <ProductUI
        product={resolved.product}
        summary={resolved.summary}
        similarProducts={resolved.similarProducts}
        sameBrandProducts={resolved.sameBrandProducts}
      />
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] bg-stone-50 px-6 text-center">
      <p className="text-[11px] tracking-[0.3em] uppercase text-stone-400 mb-6 font-semibold">
        Error 404
      </p>
      <h1 className="font-serif-display text-5xl md:text-7xl text-stone-900 mb-6 leading-tight">
        Page Not Found
      </h1>
      <p className="text-stone-500 max-w-md mx-auto mb-10 leading-relaxed">
        The scent you are looking for seems to have faded away. The page might have been removed, had its name changed, or is temporarily unavailable.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 bg-stone-900 text-white px-8 py-4 text-sm font-semibold tracking-widest uppercase hover:bg-[#d4af37] transition-colors duration-300"
      >
        Return to Shop <ArrowRight size={16} />
      </Link>
    </div>
  );
}
