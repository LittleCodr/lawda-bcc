"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTopLoader } from "nextjs-toploader";
import {
  ArrowRight,
  Authentic,
  BundleOffer,
  Gift,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "@/components/icons";
import { useCartStore } from "@/lib/store";
import { formatPriceINR } from "@/lib/catalog-types";
import { COMPLIMENTARY_GIFT } from "@/lib/site-config";
import { trackEcommerceEvent } from "@/lib/analytics";
import ShimmerImage from "@/components/ShimmerImage";
import HoldButton from "@/components/motion/HoldButton";
import { LinkPendingSpinner } from "@/components/LinkPendingIndicator";

const emptySubscribe = () => () => {};

export default function CartDrawer() {
  const {
    items,
    isOpen,
    setIsOpen,
    removeItem,
    updateQuantity,
    totalPrice,
    totalItems,
    autoDiscountPercentage,
    autoDiscountAmount,
    discountedTotal,
  } = useCartStore();

  const router = useRouter();
  const topLoader = useTopLoader();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [navigatingCheckout, setNavigatingCheckout] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const displayItems = mounted ? items : [];
  const subtotal = mounted ? totalPrice() : 0;
  const count = mounted ? totalItems() : 0;
  const discountPct = mounted ? autoDiscountPercentage() : 0;
  const discountAmt = mounted ? autoDiscountAmount() : 0;
  const finalTotal = mounted ? discountedTotal() : 0;

  const handleCheckout = () => {
    setNavigatingCheckout(true);
    topLoader.start();
    setIsOpen(false);
    router.push("/checkout");
    setTimeout(() => setNavigatingCheckout(false), 1200);
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const panel = dialogRef.current?.firstElementChild;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      setIsOpen(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      data-side="right"
      onCancel={(e) => {
        e.preventDefault();
        setIsOpen(false);
      }}
      onClick={handleBackdropClick}
      aria-label="Shopping bag"
      className="fc-drawer"
    >
      <div className="ml-auto fc-drawer-panel w-full max-w-md h-full bg-canvas flex flex-col border-l border-line shadow-2xl">
        {/* Drawer Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-line flex items-center justify-between bg-surface">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={18} className="text-ink" />
            <h2 className="font-display text-xl font-semibold text-ink">
              Your Bag ({count})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 rounded-full hover:bg-canvas border border-transparent hover:border-line text-ink transition-colors cursor-pointer"
          >
            <X size={19} />
          </button>
        </div>

        {/* Tiered Bundle Progress Bar */}
        {displayItems.length > 0 && (
          <div className="px-5 sm:px-6 py-3 bg-brand-tint border-b border-line text-xs text-ink">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="font-semibold flex items-center gap-1.5">
                <BundleOffer size={13} className="text-brand-ink" />
                {count >= 3
                  ? "5% Mega Bundle Discount Unlocked!"
                  : count === 2
                    ? "3% OFF Unlocked! Add 1 more bottle for 5% OFF"
                    : "Add 1 more perfume to unlock 3% OFF (5% OFF on 3+)"}
              </span>
              <span className="text-xs font-bold text-brand-ink">
                {count >= 3 ? "MAX TIER" : `${count}/3`}
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#E8E6E1] rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-ink transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round((count / 3) * 100))}%` }}
              />
            </div>
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {displayItems.length === 0 ? (
            <div className="py-12 text-center space-y-5">
              <div className="w-14 h-14 mx-auto rounded-full bg-surface border border-line flex items-center justify-center">
                <ShoppingBag size={24} className="text-brand-ink" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-semibold text-ink mb-1">
                  Your bag is empty
                </h3>
                <p className="text-xs text-muted max-w-xs mx-auto leading-relaxed">
                  Every order includes free pan-India express shipping and a complimentary {COMPLIMENTARY_GIFT.title}.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 pt-2">
                <Link
                  href="/collections/bestsellers"
                  onClick={() => setIsOpen(false)}
                  className="btn-luxury-primary py-3 text-xs w-full"
                >
                  Shop Bestselling Scents
                </Link>
                <Link
                  href="/collections/middle-eastern-perfumes"
                  onClick={() => setIsOpen(false)}
                  className="btn-luxury-secondary py-2.5 text-xs w-full"
                >
                  Browse Middle Eastern perfumes
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Cart Line Items */}
              <div className="divide-y divide-line">
                {displayItems.map((item) => {
                  const key = item.cartItemId || item.id;
                  return (
                    <div key={key} className="py-4 first:pt-0 flex gap-3.5 items-start">
                      <div className="plate w-20 h-20 rounded-[12px] border border-line p-1.5 shrink-0 flex items-center justify-center">
                        <ShimmerImage sizes="96px"
                          src={item.image || "/placeholder.svg"}
                          alt={item.title}
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-[13px] font-semibold text-ink leading-snug line-clamp-2">
                            {item.title}
                          </h4>
                          <HoldButton
                            label={`Remove ${item.title}`}
                            onConfirm={() => {
                              trackEcommerceEvent("remove_from_cart", {
                                value: item.price * item.quantity,
                                items: [
                                  {
                                    item_id: item.id,
                                    item_name: item.title,
                                    item_variant: item.variantTitle,
                                    price: item.price,
                                    quantity: item.quantity,
                                  },
                                ],
                              });
                              removeItem(key);
                            }}
                            className="text-muted hover:text-brand-ink transition-colors shrink-0"
                          >
                            <Trash2 size={15} />
                          </HoldButton>
                        </div>

                        {item.variantTitle && item.variantTitle !== "Default Title" && (
                          <p className="text-xs text-muted mt-0.5">
                            Size: {item.variantTitle}
                          </p>
                        )}

                        {item.customName && (
                          <p className="text-xs text-muted mt-0.5">
                            Engraving: {item.customName}
                          </p>
                        )}

                        <div className="mt-2.5 flex items-center justify-between gap-3">
                          <div className="inline-flex items-center border border-line-strong rounded-[6px] bg-surface">
                            <button
                              type="button"
                              onClick={() => updateQuantity(key, item.quantity - 1)}
                              aria-label={`Decrease quantity of ${item.title}`}
                              className="p-1.5 text-muted hover:text-ink cursor-pointer"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="w-7 text-center text-xs font-bold text-ink tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(key, item.quantity + 1)}
                              aria-label={`Increase quantity of ${item.title}`}
                              className="p-1.5 text-muted hover:text-ink cursor-pointer"
                            >
                              <Plus size={12} />
                            </button>
                          </div>

                          <p className="text-sm font-bold text-ink tabular-nums">
                            {formatPriceINR(item.price * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Complimentary 10ML Decant */}
              <div className="p-3 rounded-[8px] border border-line bg-surface flex items-center gap-3">
                <div className="w-12 h-12 rounded-[6px] bg-canvas border border-line p-1 shrink-0 flex items-center justify-center">
                  <ShimmerImage
                    src={COMPLIMENTARY_GIFT.image} sizes="96px"
                    alt={`Complimentary ${COMPLIMENTARY_GIFT.title}`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Gift size={12} className="text-brand-ink" />
                    <span className="text-xs font-bold text-brand-ink">
                      Complimentary Bonus
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-ink leading-snug">
                    {COMPLIMENTARY_GIFT.title}
                  </p>
                  <p className="text-xs text-muted">
                    Included automatically with every order
                  </p>
                </div>
                <span className="text-xs font-bold text-stock shrink-0">FREE</span>
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer */}
        {displayItems.length > 0 && (
          <div className="px-5 sm:px-6 py-4 border-t border-line bg-surface space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="font-medium tabular-nums">{formatPriceINR(subtotal)}</span>
              </div>
              {discountAmt > 0 && (
                <div className="flex justify-between text-stock font-semibold">
                  <span>Bundle Savings ({discountPct}% OFF)</span>
                  <span className="tabular-nums">−{formatPriceINR(discountAmt)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>India Express Shipping</span>
                <span className="font-semibold text-stock">FREE</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-line">
                <span className="font-semibold text-ink">Estimated Total</span>
                <span className="font-display text-2xl font-semibold text-ink tabular-nums">
                  {formatPriceINR(finalTotal)}
                </span>
              </div>
              <p className="text-xs text-muted">
                Spend ₹5,000+ and apply <strong>OCTOPUS5</strong> at checkout for 5% OFF.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={navigatingCheckout}
                onClick={handleCheckout}
                className="w-full btn-luxury-primary py-3.5 text-xs disabled:opacity-75"
              >
                {navigatingCheckout ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Opening Checkout...</span>
                  </>
                ) : (
                  <>
                    <span>Proceed to Checkout</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
              <Link
                href="/cart"
                onClick={() => setIsOpen(false)}
                className="w-full btn-luxury-secondary py-2.5 text-xs text-center"
              >
                <span>View Full Bag Page</span>
                <LinkPendingSpinner size={13} />
              </Link>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-xs text-muted">
              <Authentic size={13} className="text-stock" />
              <span>100% Sealed &amp; Insured Delivery</span>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
