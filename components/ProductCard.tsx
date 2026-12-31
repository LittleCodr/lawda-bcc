"use client";

import Link from "@/components/HoverLink";
import { Expand, ExternalLink, ShoppingBag } from "lucide-react";
import { useRef, useState } from "react";
import type { ProductSummary } from "@/lib/catalog-types";
import { formatPriceINR, getOfficialBuyOctopusUrl } from "@/lib/catalog-types";
import { getCanonicalProductPath, getCanonicalBrandPath } from "@/lib/seo";
import type { Product as LegacyProduct } from "@/lib/products";
import { useCartStore } from "@/lib/store";
import MorphButton from "@/components/motion/MorphButton";
import WishlistButton from "@/components/WishlistButton";
import ShimmerImage from "@/components/ShimmerImage";
import { CardLinkPendingPill } from "@/components/LinkPendingIndicator";
import { trackEcommerceEvent } from "@/lib/analytics";
import { useBlackFridayActive } from "@/lib/black-friday";
import { flyToCart } from "@/lib/cart-motion";
import { photoSrcSet } from "@/lib/photo-sizes";
import { openQuickView } from "@/lib/quick-view";

type CardInput = ProductSummary | LegacyProduct;

function normalizeCardProduct(input: CardInput) {
  if ("handle" in input) {
    const defaultVariant =
      input.variants.find((v) => v.available) || input.variants[0] || null;
    return {
      id: input.id,
      handle: input.handle,
      title: input.title,
      brand: input.brand,
      brandSlug: input.brandSlug,
      gender: input.gender,
      concentrationShort: input.concentrationShort,
      primarySize: input.primarySize,
      price: defaultVariant ? defaultVariant.price : input.price,
      compareAtPrice: defaultVariant
        ? defaultVariant.compareAtPrice
        : input.compareAtPrice,
      discountPct: input.discountPct,
      available: input.available,
      isNewArrival: input.isNewArrival,
      isFlagship: input.isFlagship,
      image: input.image || "/placeholder.svg",
      secondaryImage: input.secondaryImage || null,
      variantId: defaultVariant?.id,
      variantTitle: defaultVariant?.title || input.primarySize,
    };
  }

  const discountPct =
    input.compareAtPrice > input.price
      ? Math.round(((input.compareAtPrice - input.price) / input.compareAtPrice) * 100)
      : 0;
  const legacyId = input.sku || input.slug;
  const genderLabel =
    /her|women/i.test(input.gender)
      ? "Women"
      : /him|men/i.test(input.gender)
        ? "Men"
        : "Unisex";
  return {
    id: legacyId,
    handle: input.slug,
    title: input.name,
    brand: "Octopus Perfume",
    brandSlug: "octopus-perfume",
    gender: genderLabel,
    concentrationShort: "EDP",
    primarySize: "50ML",
    price: input.price,
    compareAtPrice: input.compareAtPrice > input.price ? input.compareAtPrice : null,
    discountPct,
    available: true,
    isNewArrival: false,
    isFlagship: true,
    image: input.images?.grid || input.images?.hero || "/placeholder.svg",
    secondaryImage: input.images?.box || input.images?.mood || null,
    variantId: legacyId,
    variantTitle: "50ML EDP",
  };
}

export default function ProductCard({
  product,
  priority = false,
}: {
  product: CardInput;
  index?: number;
  priority?: boolean;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const isBlackFriday = useBlackFridayActive();
  const plateRef = useRef<HTMLDivElement>(null);
  // The second photo is only fetched once someone points at the card
  const [hovered, setHovered] = useState(false);
  const [secondReady, setSecondReady] = useState(false);

  const p = normalizeCardProduct(product);
  const href = getCanonicalProductPath(p.handle);
  const canQuickView = "handle" in product;

  const handleQuickAdd = async () => {
    await flyToCart(plateRef.current);
    addItem(
      {
        id: p.id,
        title: p.title,
        price: p.price,
        image: p.image,
        quantity: 1,
        variantId: p.variantId,
        variantTitle: p.variantTitle,
      },
      { open: false }
    );
    trackEcommerceEvent("add_to_cart", {
      value: p.price,
      items: [
        {
          item_id: p.id,
          item_name: p.title,
          item_brand: p.brand,
          item_variant: p.variantTitle,
          price: p.price,
          quantity: 1,
        },
      ],
    });
  };

  const badge = !p.available
    ? { text: "Sold out", tone: "bg-night text-white" }
    : p.discountPct > 0
      ? { text: `${isBlackFriday ? "Black Friday " : ""}−${p.discountPct}%`, tone: "bg-brand-ink text-white" }
      : p.isFlagship
        ? { text: "House scent", tone: "bg-brand-deep text-white" }
        : p.isNewArrival
          ? { text: "New", tone: "bg-brand-accent text-white" }
          : null;

  const specs = [
    p.primarySize,
    p.concentrationShort && !p.primarySize.toLowerCase().includes(p.concentrationShort.toLowerCase())
      ? p.concentrationShort
      : "",
    p.gender,
  ].filter(Boolean);

  return (
    <article
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      className="group flex flex-col h-full bg-canvas border border-line hover:border-line-strong rounded-[16px] p-1.5 hover:shadow-luxury-hover transition-[box-shadow,border-color] duration-200"
    >
      <div ref={plateRef} className="plate relative aspect-[4/5] rounded-[10px] overflow-hidden">
        <Link href={href} className="relative block w-full h-full p-4 sm:p-5" aria-label={p.title}>
          <ShimmerImage
            src={p.image}
            alt={`${p.brand} ${p.title} bottle`}
            width={400}
            height={500}
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            className={`w-full h-full object-contain transition-[opacity,scale] duration-300 ${
              secondReady ? "group-hover:opacity-0" : ""
            } group-hover:scale-[1.04] motion-reduce:transition-none ${!p.available ? "opacity-55 grayscale-[35%]" : ""}`}
          />
          {hovered && p.secondaryImage && (
            <img
              src={p.secondaryImage}
              srcSet={photoSrcSet(p.secondaryImage, [360, 540])}
              sizes="(min-width: 1280px) 230px, 28vw"
              alt=""
              onLoad={() => setSecondReady(true)}
              className={`absolute inset-0 w-full h-full object-contain p-4 sm:p-5 opacity-0 transition-[opacity,scale] duration-300 motion-reduce:transition-none ${
                secondReady ? "group-hover:opacity-100 group-hover:scale-[1.04]" : ""
              }`}
            />
          )}
          <CardLinkPendingPill />
        </Link>

        {badge && (
          <span
            className={`absolute top-2 left-2 pointer-events-none text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums ${badge.tone}`}
          >
            {badge.text}
          </span>
        )}

        <div className="absolute top-2 right-2 z-10">
          <WishlistButton handle={p.handle} title={p.title} className="w-9 h-9" />
        </div>

        {canQuickView && (
          <button
            type="button"
            onClick={() => openQuickView(product, plateRef.current)}
            aria-label={`Quick view ${p.title}`}
            className="absolute bottom-2 right-2 z-10 h-9 min-w-9 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-full bg-canvas/90 hover:bg-canvas border border-line text-xs font-semibold text-ink cursor-pointer transition-[opacity,translate] duration-200 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0"
          >
            <Expand size={14} strokeWidth={2.25} aria-hidden="true" />
            <span className="hidden sm:inline">Quick view</span>
          </button>
        )}
      </div>

      <div className="flex-1 flex flex-col px-2 pt-3 pb-1.5">
        <Link
          href={getCanonicalBrandPath(p.brandSlug)}
          className="self-start max-w-full min-h-6 min-w-6 leading-6 text-xs text-muted hover:text-brand-ink transition-colors truncate"
        >
          {p.brand}
        </Link>

        <Link href={href} className="block">
          <h3 className="text-[13px] sm:text-[14px] font-semibold text-ink group-hover:text-brand-ink transition-colors leading-[1.35] line-clamp-2 min-h-[2.7em]">
            {p.title}
          </h3>
        </Link>

        <p className="text-xs text-muted mt-1 truncate">{specs.join(", ")}</p>

        <div className="mt-auto pt-3 flex items-baseline gap-2 flex-wrap">
          <span className="text-base font-bold text-ink tabular-nums">{formatPriceINR(p.price)}</span>
          {p.compareAtPrice && p.compareAtPrice > p.price && (
            <s className="text-xs text-muted tabular-nums">{formatPriceINR(p.compareAtPrice)}</s>
          )}
        </div>

        <div className="mt-3">
          {p.isFlagship ? (
            <a
              href={getOfficialBuyOctopusUrl(p.handle)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-10 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 bg-night text-white hover:bg-brand-ink transition-colors touch-manipulation"
            >
              Buy on BuyOctopus <ExternalLink size={13} strokeWidth={2.25} />
            </a>
          ) : p.available && p.price > 0 ? (
            <MorphButton
              onAction={handleQuickAdd}
              busyLabel="Adding"
              doneLabel="In your bag"
              className="w-full h-10 rounded-full text-[13px] font-semibold bg-surface text-ink border border-line hover:bg-brand-ink hover:text-white hover:border-brand-ink touch-manipulation cursor-pointer"
            >
              <ShoppingBag size={14} strokeWidth={2.25} /> Add to bag
            </MorphButton>
          ) : (
            <Link
              href={href}
              className="w-full h-10 rounded-full text-[13px] font-semibold inline-flex items-center justify-center border border-line text-muted hover:border-line-strong transition-colors"
            >
              View details
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
