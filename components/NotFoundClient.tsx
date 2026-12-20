"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import type { ProductSummary } from "@/lib/catalog-types";
import { formatPriceINR } from "@/lib/catalog-types";
import { findStaticProductByHandle } from "@/lib/static-catalog";
import { useCartStore } from "@/lib/store";
import { getCanonicalBrandPath } from "@/lib/seo";
import ShimmerImage from "@/components/ShimmerImage";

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
  "/brands/octopus-perfumes-by-harsh-beniwal": "/harsh-beniwal/octopus/perfumes",
};

export default function NotFoundClient() {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);

  const [checking, setChecking] = useState(true);
  const [product, setProduct] = useState<ProductSummary | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [added, setAdded] = useState(false);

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
    findStaticProductByHandle(handle)
      .then((found) => {
        setProduct(found);
      })
      .catch(() => {
        setProduct(null);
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
          Locating Fragrance...
        </p>
      </div>
    );
  }

  if (product) {
    const activeVariant = product.variants[selectedVariantIdx] || product.variants[0] || null;
    const activePrice = activeVariant ? activeVariant.price : product.price;
    const activeCompare = activeVariant ? activeVariant.compareAtPrice : product.compareAtPrice;
    const activeAvailable = activeVariant ? activeVariant.available : product.available;
    const savePct =
      activeCompare && activeCompare > activePrice
        ? Math.round(((activeCompare - activePrice) / activeCompare) * 100)
        : product.discountPct;

    const handleAdd = (buyNow = false) => {
      addItem({
        id: product.id,
        slug: product.handle,
        title: product.title,
        price: activePrice,
        image: product.image,
        quantity: 1,
        variantId: activeVariant?.id,
        variantTitle: activeVariant?.title || product.primarySize,
        brand: product.brand,
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 1400);
      if (buyNow) {
        router.push("/checkout");
      } else {
        openCart();
      }
    };

    return (
      <div className="bg-white py-10 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <nav aria-label="Breadcrumb" className="text-xs text-stone-500 mb-6 flex items-center gap-2">
            <Link href="/" className="hover:text-stone-900">Home</Link>
            <span>/</span>
            <Link href={getCanonicalBrandPath(product.brandSlug)} className="hover:text-stone-900">
              {product.brand}
            </Link>
            <span>/</span>
            <span className="text-stone-900 font-medium truncate">{product.title}</span>
          </nav>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
            <div className="relative aspect-square bg-[#F7F6F3] border border-[#E8E6E1] rounded-[12px] overflow-hidden">
              <ShimmerImage
                src={product.image}
                alt={product.title}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-contain p-6"
                priority
              />
            </div>

            <div className="space-y-5">
              <div>
                <Link
                  href={getCanonicalBrandPath(product.brandSlug)}
                  className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A7953] hover:underline"
                >
                  {product.brand}
                </Link>
                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1F1D1B] mt-2 leading-tight">
                  {product.title}
                </h1>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-2.5 py-1 rounded bg-[#F7F6F3] border border-[#E8E6E1] text-[#3E3C38]">
                  {product.concentrationShort || product.concentration}
                </span>
                <span className="px-2.5 py-1 rounded bg-[#F7F6F3] border border-[#E8E6E1] text-[#3E3C38]">
                  {product.gender}
                </span>
                <span className="px-2.5 py-1 rounded bg-[#F7F6F3] border border-[#E8E6E1] text-[#3E3C38]">
                  {activeVariant?.title || product.primarySize}
                </span>
              </div>

              <div className="p-4 rounded-[10px] bg-[#FAF8F4] border border-[#E8E6E1]">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-bold text-[#1F1D1B]">
                    {formatPriceINR(activePrice)}
                  </span>
                  {activeCompare && activeCompare > activePrice && (
                    <span className="text-base text-stone-400 line-through">
                      {formatPriceINR(activeCompare)}
                    </span>
                  )}
                  {savePct > 0 && (
                    <span className="px-2 py-0.5 text-xs font-bold bg-[#A32020] text-white rounded">
                      SAVE {savePct}%
                    </span>
                  )}
                </div>
                <p className="text-xs text-emerald-700 font-medium mt-1.5">
                  {activeAvailable ? "In Stock & Ready to Ship • Free Express Delivery" : "Currently Out of Stock"}
                </p>
              </div>

              {product.variants.length > 1 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5C5954] mb-2">
                    Select Size / Option
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v, idx) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantIdx(idx)}
                        className={`px-3.5 py-2 rounded-[6px] text-xs font-semibold border transition-colors cursor-pointer ${
                          idx === selectedVariantIdx
                            ? "bg-[#1F1D1B] text-white border-[#1F1D1B]"
                            : "bg-white text-[#242424] border-[#D4CFC7] hover:border-[#1F1D1B]"
                        }`}
                      >
                        {v.title} — {formatPriceINR(v.price)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  disabled={!activeAvailable}
                  onClick={() => handleAdd(false)}
                  className="flex-1 inline-flex items-center justify-center gap-2 border border-[#1F1D1B] text-[#1F1D1B] hover:bg-[#F7F6F3] px-6 py-3.5 rounded-[6px] text-xs font-bold uppercase tracking-[0.14em] disabled:opacity-40 cursor-pointer"
                >
                  {added ? <Check size={16} /> : <ShoppingBag size={16} />}
                  {added ? "Added to Bag" : "Add to Bag"}
                </button>
                <button
                  type="button"
                  disabled={!activeAvailable}
                  onClick={() => handleAdd(true)}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-[#1F1D1B] hover:bg-[#9A7953] text-white px-6 py-3.5 rounded-[6px] text-xs font-bold uppercase tracking-[0.14em] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Buy Now
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-[#5C5954]">
                <div className="flex items-center gap-2 p-3 bg-[#F7F6F3] rounded-[8px]">
                  <ShieldCheck size={16} className="text-[#9A7953] shrink-0" />
                  <span>100% Authentic Sealed Pack</span>
                </div>
                <div className="flex items-center gap-2 p-3 bg-[#F7F6F3] rounded-[8px]">
                  <Truck size={16} className="text-[#9A7953] shrink-0" />
                  <span>Complimentary 7ML Tester</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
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
