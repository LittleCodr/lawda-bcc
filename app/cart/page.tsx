"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Authentic,
  BundleOffer,
  Gift,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from "@/components/icons";
import { useCartStore } from "@/lib/store";
import { formatPriceINR } from "@/lib/catalog-types";
import { COMPLIMENTARY_GIFT } from "@/lib/site-config";
import ShimmerImage from "@/components/ShimmerImage";
import { LinkPendingSpinner } from "@/components/LinkPendingIndicator";

const emptySubscribe = () => () => {};

export default function CartPage() {
  const {
    items,
    removeItem,
    updateQuantity,
    clearCart,
    totalItems,
    totalPrice,
    autoDiscountPercentage,
    autoDiscountAmount,
    discountedTotal,
  } = useCartStore();

  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const displayItems = mounted ? items : [];
  const count = mounted ? totalItems() : 0;
  const subtotal = mounted ? totalPrice() : 0;
  const discountPct = mounted ? autoDiscountPercentage() : 0;
  const discountAmt = mounted ? autoDiscountAmount() : 0;
  const finalTotal = mounted ? discountedTotal() : 0;

  return (
    <div className="bg-canvas min-h-[70vh] py-10 sm:py-14">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-line mb-8">
          <div>
            <p className="text-xs font-semibold text-brand-ink mb-1">
              Review Order
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
              Your Shopping Bag ({count})
            </h1>
          </div>
          {displayItems.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-medium text-muted hover:text-brand-ink underline underline-offset-4 cursor-pointer"
            >
              Clear Shopping Bag
            </button>
          )}
        </div>

        {displayItems.length === 0 ? (
          <div className="bg-surface border border-line rounded-[12px] p-10 sm:p-16 text-center max-w-2xl mx-auto">
            <div className="w-16 h-16 rounded-full bg-canvas border border-line mx-auto flex items-center justify-center mb-5">
              <ShoppingBag size={26} className="text-brand-ink" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink mb-2">
              Your fragrance bag is empty
            </h2>
            <p className="text-sm text-muted max-w-md mx-auto mb-7 leading-relaxed">
              Explore over 16,000 factory-sealed designer, niche, and Middle Eastern creations. Orders include free pan-India express shipping and a complimentary {COMPLIMENTARY_GIFT.title}.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link href="/collections/bestsellers" className="btn-luxury-primary px-6 py-3 text-xs">
                Shop Bestsellers
              </Link>
              <Link href="/collections/middle-eastern-perfumes" className="btn-luxury-secondary px-6 py-3 text-xs">
                Explore Middle Eastern Houses
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Line Items */}
            <div className="lg:col-span-8 space-y-4">
              {/* Tiered Discount Banner */}
              <div className="p-4 rounded-[8px] bg-brand-tint border border-line flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm text-ink">
                  <BundleOffer size={16} className="text-brand-ink" />
                  <span className="font-medium">
                    {count >= 3
                      ? "5% Mega Bundle Discount active across all fragrances."
                      : count === 2
                        ? "3% Bundle Discount active — add 1 more bottle to unlock 5% OFF."
                        : "Add 1 more fragrance to unlock 3% OFF automatically (or 2 more for 5% OFF)."}
                  </span>
                </div>
                <Link
                  href="/collections/all"
                  className="text-xs font-semibold text-brand-ink hover:text-ink underline underline-offset-4"
                >
                  Continue Shopping
                </Link>
              </div>

              <div className="border border-line rounded-[10px] divide-y divide-line bg-canvas overflow-hidden">
                {displayItems.map((item) => {
                  const key = item.cartItemId || item.id;
                  return (
                    <div
                      key={key}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center"
                    >
                      <div className="w-24 h-24 rounded-[8px] bg-surface border border-line p-2 shrink-0 flex items-center justify-center">
                        <ShimmerImage sizes="96px"
                          src={item.image || "/placeholder.svg"}
                          alt={item.title}
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="text-base font-medium text-ink leading-snug">
                          {item.title}
                        </h3>
                        {item.variantTitle && item.variantTitle !== "Default Title" && (
                          <p className="text-xs text-muted mt-1">
                            Variant: {item.variantTitle}
                          </p>
                        )}
                        <p className="text-xs font-medium text-stock mt-1">
                          Unit Price: {formatPriceINR(item.price)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-5">
                        <div className="inline-flex items-center border border-line-strong rounded-[6px] bg-surface">
                          <button
                            type="button"
                            onClick={() => updateQuantity(key, item.quantity - 1)}
                            aria-label={`Decrease quantity for ${item.title}`}
                            className="p-2 text-muted hover:text-ink cursor-pointer"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-9 text-center text-sm font-bold text-ink tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(key, item.quantity + 1)}
                            aria-label={`Increase quantity for ${item.title}`}
                            className="p-2 text-muted hover:text-ink cursor-pointer"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <p className="text-base font-bold text-ink min-w-[84px] text-right tabular-nums">
                          {formatPriceINR(item.price * item.quantity)}
                        </p>

                        <button
                          type="button"
                          onClick={() => removeItem(key)}
                          aria-label={`Remove ${item.title}`}
                          className="p-2 text-muted hover:text-brand-ink transition-colors cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Complimentary 10ML Decant Row */}
              <div className="p-4 rounded-[10px] border border-line bg-surface flex items-center gap-4">
                <div className="w-14 h-14 rounded-[8px] bg-canvas border border-line p-1.5 shrink-0 flex items-center justify-center">
                  <ShimmerImage
                    src={COMPLIMENTARY_GIFT.image} sizes="96px"
                    alt={`Complimentary ${COMPLIMENTARY_GIFT.title}`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-brand-ink flex items-center gap-1.5">
                    <Gift size={13} /> Complimentary Bonus Added
                  </p>
                  <p className="text-sm font-semibold text-ink">
                    {COMPLIMENTARY_GIFT.title}
                  </p>
                  <p className="text-xs text-muted">
                    Included with your order at zero additional charge.
                  </p>
                </div>
                <span className="text-xs font-bold text-stock bg-canvas border border-line px-2.5 py-1 rounded-[4px]">
                  FREE
                </span>
              </div>
            </div>

            {/* Right Summary Box */}
            <aside className="lg:col-span-4 bg-surface border border-line rounded-[12px] p-6 space-y-5 sticky top-24">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm border-b border-line pb-4">
                <div className="flex justify-between text-muted">
                  <span>Catalog Subtotal ({count} items)</span>
                  <span className="font-medium text-ink tabular-nums">
                    {formatPriceINR(subtotal)}
                  </span>
                </div>

                {discountAmt > 0 && (
                  <div className="flex justify-between text-stock font-semibold">
                    <span>Automatic Bundle ({discountPct}% OFF)</span>
                    <span className="tabular-nums">−{formatPriceINR(discountAmt)}</span>
                  </div>
                )}

                <div className="flex justify-between text-muted">
                  <span>India Express Delivery</span>
                  <span className="font-semibold text-stock">FREE</span>
                </div>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="font-semibold text-ink">Estimated Total</span>
                <span className="font-display text-3xl font-semibold text-ink tabular-nums">
                  {formatPriceINR(finalTotal)}
                </span>
              </div>

              <p className="text-xs text-muted bg-canvas p-3 rounded-[6px] border border-line">
                Spend ₹5,000+? Apply coupon <strong className="text-ink">OCTOPUS5</strong> at checkout for an extra{" "}
                <strong className="text-ink">5% OFF</strong>.
              </p>

              <Link href="/checkout" className="w-full btn-luxury-primary py-4 text-xs">
                <span>Proceed to Checkout</span>
                <ArrowRight size={15} />
                <LinkPendingSpinner size={14} />
              </Link>

              <div className="space-y-2 pt-2 text-xs text-muted">
                <div className="flex items-center gap-2">
                  <Authentic size={14} className="text-stock" />
                  <span>100% Genuine Sealed Perfumes with Batch Codes</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck size={14} className="text-brand-ink" />
                  <span>Insured Pan-India Prepaid Dispatch</span>
                </div>
              </div>

              <div className="pt-3 border-t border-line text-xs text-muted text-center">
                Need guidance or advice? Concierge Support:{" "}
                <a href="mailto:hello@buyoctopusperfume.in" className="font-semibold text-brand-ink hover:underline">
                  hello@buyoctopusperfume.in
                </a>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

