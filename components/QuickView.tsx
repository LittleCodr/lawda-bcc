"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, ShoppingBag, X } from "lucide-react";
import MorphButton from "@/components/motion/MorphButton";
import WishlistButton from "@/components/WishlistButton";
import { trackEcommerceEvent } from "@/lib/analytics";
import { flyToCart } from "@/lib/cart-motion";
import { formatPriceINR, getOfficialBuyOctopusUrl, type ProductSummary } from "@/lib/catalog-types";
import { photoSrcSet } from "@/lib/photo-sizes";
import { closeQuickView, useQuickView } from "@/lib/quick-view";
import { getCanonicalProductPath } from "@/lib/seo";
import { loadProductDetail, type ProductDetailShardEntry } from "@/lib/static-catalog";
import { useCartStore } from "@/lib/store";

export default function QuickView() {
  const product = useQuickView((s) => s.product);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (useQuickView.getState().product) useQuickView.setState({ product: null });
  }, [pathname]);

  return product ? <QuickViewDialog key={product.id} product={product} dialogRef={dialogRef} /> : null;
}

function QuickViewDialog({
  product,
  dialogRef,
}: {
  product: ProductSummary;
  dialogRef: React.RefObject<HTMLDialogElement | null>;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const [detail, setDetail] = useState<ProductDetailShardEntry | null>(null);
  const [photo, setPhoto] = useState(product.image);
  const [variantId, setVariantId] = useState(
    (product.variants.find((v) => v.available) || product.variants[0])?.id
  );
  const photoRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    let live = true;
    loadProductDetail(product.handle).then(
      (d) => live && setDetail(d),
      () => {}
    );
    return () => {
      live = false;
    };
  }, [product.handle]);

  const variants = detail?.vr?.length ? detail.vr : product.variants;
  const variant = variants.find((v) => v.id === variantId) || variants[0];
  const price = variant?.price || product.price;
  const compareAt = variant ? variant.compareAtPrice : product.compareAtPrice;
  const inStock = variant ? variant.available : product.available;
  const photos = (detail?.im?.length ? detail.im.map((im) => im.src) : [product.image, product.secondaryImage])
    .filter((src): src is string => Boolean(src))
    .slice(0, 5);
  const notes = detail?.nt ?? product.notes;
  const href = getCanonicalProductPath(product.handle);

  const add = async () => {
    const landing = flyToCart(photoRef.current);
    await landing;
    addItem(
      {
        id: product.id,
        title: product.title,
        price,
        image: product.image,
        quantity: 1,
        variantId: variant?.id,
        variantTitle: variant?.title || product.primarySize,
      },
      { open: false }
    );
    trackEcommerceEvent("add_to_cart", {
      value: price,
      items: [
        {
          item_id: product.id,
          item_name: product.title,
          item_brand: product.brand,
          item_variant: variant?.title || product.primarySize,
          price,
          quantity: 1,
        },
      ],
    });
  };

  return (
    <dialog
      ref={(el) => {
        dialogRef.current = el;
        if (el && !el.open) el.showModal();
      }}
      aria-label={`Quick view: ${product.title}`}
      onCancel={(e) => {
        e.preventDefault();
        closeQuickView();
      }}
      onClick={(e) => e.target === e.currentTarget && closeQuickView()}
      className="fc-dialog w-[min(94vw,880px)]"
    >
      <div className="relative grid sm:grid-cols-2 gap-3 sm:gap-6 max-h-[88dvh] overflow-y-auto overscroll-contain bg-canvas rounded-[24px] p-3">
        <button
          type="button"
          onClick={closeQuickView}
          aria-label="Close quick view"
          className="absolute top-5 right-5 z-10 w-10 h-10 rounded-full bg-canvas border border-line inline-flex items-center justify-center text-ink cursor-pointer"
        >
          <X size={18} />
        </button>

        <div>
          <div className="plate relative aspect-square rounded-[12px] overflow-hidden" style={{ viewTransitionName: "quick-photo" }}>
            <img
              ref={photoRef}
              key={photo}
              src={photo}
              srcSet={photoSrcSet(photo, [540, 900])}
              sizes="(min-width: 768px) 420px, 88vw"
              alt={product.title}
              className={`absolute inset-0 w-full h-full object-contain p-6 ${photo === product.image && !detail ? "" : "sweep-in"}`}
            />
          </div>
          {photos.length > 1 && (
            <div className="flex gap-2 mt-2">
              {photos.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  aria-label={`Show photo ${i + 1}`}
                  aria-pressed={src === photo}
                  onClick={() => setPhoto(src)}
                  className={`plate w-14 h-14 rounded-[10px] p-1 border cursor-pointer ${
                    src === photo ? "border-ink" : "border-line hover:border-line-strong"
                  }`}
                >
                  <img src={src} alt="" loading="lazy" className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col px-2 pb-2 sm:py-4 sm:pr-4">
          <p className="text-[13px] text-muted">{product.brand}</p>
          <h2 className="font-display text-2xl sm:text-[28px] font-semibold leading-[1.1] tracking-[-0.02em] text-ink mt-1 pr-10">
            {product.title}
          </h2>
          <p className="mt-3 flex items-baseline gap-2.5">
            <span className="text-2xl font-bold tabular-nums">{formatPriceINR(price)}</span>
            {compareAt && compareAt > price && (
              <s className="text-sm text-muted tabular-nums">{formatPriceINR(compareAt)}</s>
            )}
          </p>

          {notes && (notes.top.length > 0 || notes.heart.length > 0 || notes.base.length > 0) && (
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
              {(["top", "heart", "base"] as const).map(
                (layer) =>
                  notes[layer].length > 0 && (
                    <div key={layer} className="contents">
                      <dt className="text-muted capitalize">{layer}</dt>
                      <dd className="text-ink">{notes[layer].slice(0, 5).join(", ")}</dd>
                    </div>
                  )
              )}
            </dl>
          )}
          {detail?.pd && <p className="mt-4 text-[13px] leading-relaxed text-muted line-clamp-4">{detail.pd}</p>}

          {variants.length > 1 && (
            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Size">
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={v.id === variant?.id}
                  onClick={() => {
                    setVariantId(v.id);
                    if (v.featuredImage) setPhoto(v.featuredImage);
                  }}
                  className={`min-h-10 px-3.5 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                    v.id === variant?.id ? "bg-night text-white border-ink" : "border-line-strong hover:border-ink"
                  } ${v.available ? "" : "line-through opacity-60"}`}
                >
                  {v.title}
                </button>
              ))}
            </div>
          )}

          <div className="mt-auto pt-6 flex gap-2">
            {product.isFlagship ? (
              <a
                href={getOfficialBuyOctopusUrl(product.handle)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-luxury-primary flex-1 h-12"
              >
                Buy on BuyOctopus <ExternalLink size={14} />
              </a>
            ) : inStock && price > 0 ? (
              <MorphButton onAction={add} busyLabel="Adding" doneLabel="In your bag" className="btn-luxury-primary flex-1 h-12">
                <ShoppingBag size={15} strokeWidth={2.25} /> Add to bag
              </MorphButton>
            ) : (
              <span className="flex-1 h-12 inline-flex items-center justify-center rounded-full bg-surface text-sm text-muted">
                Out of stock
              </span>
            )}
            <WishlistButton handle={product.handle} title={product.title} className="w-12 h-12" />
          </div>
          <Link
            href={href}
            className="mt-3 self-center text-[13px] font-semibold text-ink underline underline-offset-4 decoration-line-strong hover:text-brand-ink"
          >
            See full details
          </Link>
        </div>
      </div>
    </dialog>
  );
}
