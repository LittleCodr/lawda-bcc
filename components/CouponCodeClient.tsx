"use client";

import { useState } from "react";
import Link from "next/link";
import ShimmerImage from "@/components/ShimmerImage";
import { Authentic, Check, Copy, Coupon, Gift, Tag, Truck } from "@/components/icons";

interface Coupon {
  code: string;
  discount: string;
  title: string;
  description: string;
  validUntil: string;
  isPopular?: boolean;
  minSpend?: string;
}

const COUPONS: Coupon[] = [
  {
    code: "OCTOPUS5",
    discount: "5% OFF",
    title: "Prepaid Privilege Discount",
    description: "Flat 5% instant checkout discount on Octopus Perfumes and 430+ designer fragrance houses on minimum orders of ₹5,000.",
    validUntil: "Verified Active Today",
    isPopular: true,
    minSpend: "Min. order ₹5,000"
  },
  {
    code: "AUTO BUNDLE",
    discount: "UP TO 5% OFF",
    title: "Multi-Bottle Cart Tier",
    description: "Automatic 3% OFF when you add 2 bottles to your bag, or 5% OFF automatically on 3 or more bottles — no code required.",
    validUntil: "Auto-applied in cart",
    isPopular: false,
    minSpend: "2+ bottles in bag"
  },
  {
    code: "FREEDELIVERY",
    discount: "FREE SHIPPING",
    title: "Complimentary Air Express Shipping",
    description: "Free express pan-India air delivery across all 28 states and union territories.",
    validUntil: "Auto-applied at checkout",
    isPopular: false,
    minSpend: "All India prepaid orders"
  },
  {
    code: "FREESAMPLE10ML",
    discount: "FREE 10ML DECANT",
    title: "Complimentary Naseem Aqua 10ML Decant",
    description: "Every qualifying order automatically includes a complimentary Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men & Women (worth ₹249).",
    validUntil: "Auto-included with every order",
    isPopular: false,
    minSpend: "Included automatically"
  }
];

const BEST_SELLERS = [
  {
    name: "Octopus Overlord",
    slug: "overlord",
    subtitle: "Smoky Leather & Royal Amber Oud",
    originalPrice: "₹2,099",
    salePrice: "₹1,299",
    couponPrice: "₹1,299",
    image: "/harsh-beniwal/octopus/perfumes/images/overlord_box.png"
  },
  {
    name: "Octopus Rhapsody",
    slug: "rhapsody",
    subtitle: "Spicy Bergamot & Warm Cashmere",
    originalPrice: "₹2,099",
    salePrice: "₹1,299",
    couponPrice: "₹1,299",
    image: "/harsh-beniwal/octopus/perfumes/images/rhapsody_box.png"
  },
  {
    name: "Octopus Mirage",
    slug: "mirage",
    subtitle: "Aquatic Mineral & Fresh Marine",
    originalPrice: "₹2,099",
    salePrice: "₹1,299",
    couponPrice: "₹1,299",
    image: "/harsh-beniwal/octopus/perfumes/images/mirage_box.png"
  },
  {
    name: "Octopus Paradox",
    slug: "paradox",
    subtitle: "Bourbon Vanilla & Roasted Tonka",
    originalPrice: "₹2,099",
    salePrice: "₹1,299",
    couponPrice: "₹1,299",
    image: "/harsh-beniwal/octopus/perfumes/images/paradox_box.png"
  }
];

export default function CouponCodeClient() {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode(null);
    }, 2500);
  };

  return (
    <div className="space-y-16">
      {/* Active Coupons Grid */}
      <section>
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold mb-3">
            <Tag size={13} className="text-amber-700" />
            Verified Active Today
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-ink">
            Latest Octopus Perfume Coupon Codes & Deals
          </h2>
          <p className="text-sm text-muted mt-2">
            Click &quot;Copy Code&quot; and paste at checkout to receive immediate discounts on original Octopus Perfume fragrances.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {COUPONS.map((coupon) => {
            const isCopied = copiedCode === coupon.code;
            return (
              <div
                key={coupon.code}
                className={`relative rounded-2xl p-6 sm:p-8 border transition-all ${
                  coupon.isPopular
                    ? "bg-gradient-to-br from-amber-50 via-white to-stone-50 border-amber-300 shadow-md ring-1 ring-amber-400/40"
                    : "bg-canvas border-line shadow-xs hover:shadow-sm"
                }`}
              >
                {coupon.isPopular && (
                  <span className="absolute -top-3 right-6 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-xs">
                    Official · 5% OFF ₹5,000+
                  </span>
                )}

                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <span className="inline-block text-xs font-bold text-amber-800">
                      {coupon.discount}
                    </span>
                    <h3 className="text-lg font-display font-bold text-ink mt-1">
                      {coupon.title}
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-amber-50 border border-amber-200/80 flex items-center justify-center shrink-0">
                    <Coupon size={18} className="text-amber-600" />
                  </div>
                </div>

                <p className="text-xs text-muted leading-relaxed mb-6">
                  {coupon.description}
                </p>

                {/* Coupon Code Strip */}
                <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface/80 border border-line mb-4">
                  <div className="px-3 py-1 bg-canvas rounded-lg border border-line-strong">
                    <span className="font-mono text-base font-extrabold text-ink">
                      {coupon.code}
                    </span>
                  </div>
                  <button
                    onClick={() => copyCode(coupon.code)}
                    type="button"
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      isCopied
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-night hover:bg-black text-white"
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check size={14} /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy size={14} /> Copy Code
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-muted font-medium">
                  <span className="flex items-center gap-1"><Check size={13} /> {coupon.validUntil}</span>
                  <span>{coupon.minSpend}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Best Sellers Price with Coupon Applied */}
      <section className="bg-night text-white rounded-3xl p-8 sm:p-12 relative overflow-hidden">
        <div className="relative z-10">
          <div className="max-w-2xl mb-8">
            <span className="text-amber-400 text-xs font-bold">
              Instant Savings Simulation
            </span>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
              Popular Octopus Perfumes + Code OCTOPUS5 Eligibility
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 mt-2">
              Build a ₹5,000+ curated collection or bundle with other bottles and apply code <span className="font-mono text-amber-300 font-bold">OCTOPUS5</span> at checkout for an extra 5% OFF!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {BEST_SELLERS.map((perfume) => (
              <div
                key={perfume.slug}
                className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col justify-between hover:border-amber-400/40 transition-colors"
              >
                <div>
                  <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-4 bg-stone-950">
                    <ShimmerImage
                      src={perfume.image}
                      alt={perfume.name}
                      loading="lazy"
                    sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 92vw"
                    className="w-full h-full object-contain p-2"
                    />
                  </div>
                  <h3 className="font-display font-bold text-base text-white">
                    {perfume.name}
                  </h3>
                  <p className="text-xs text-stone-300 mt-1 line-clamp-1">
                    {perfume.subtitle}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10">
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-xl font-bold text-amber-400 font-display">
                      {perfume.couponPrice}
                    </span>
                    <span className="text-xs text-stone-300 line-through">
                      {perfume.originalPrice}
                    </span>
                    <span className="text-xs text-emerald-400 font-semibold ml-auto">
                      Save ₹800 vs MRP
                    </span>
                  </div>
                  <span className="text-xs text-stone-300 block mb-3">
                    Eligible for extra 5% OFF (₹5,000+ orders) with <strong className="text-white font-mono">OCTOPUS5</strong>
                  </span>
                  <Link
                    href={`/products/${perfume.slug}`}
                    className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs rounded-lg text-center block transition-all"
                  >
                    Shop Bottle
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Guarantee Section */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-canvas border border-line text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto mb-3">
            <Authentic size={22} />
          </div>
          <h3 className="font-display font-bold text-base text-ink">100% Original Bottles</h3>
          <p className="text-xs text-muted">
            Guaranteed authentic Octopus Perfume perfumes directly from the official flagship warehouse.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-canvas border border-line text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto mb-3">
            <Truck size={22} />
          </div>
          <h3 className="font-display font-bold text-base text-ink">Free Express Air Shipping</h3>
          <p className="text-xs text-muted">
            Complimentary express pan-India delivery dispatched within 24 hours with real-time tracking.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-canvas border border-line text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto mb-3">
            <Gift size={22} />
          </div>
          <h3 className="font-display font-bold text-base text-ink">Free Naseem Aqua 10ML Decant</h3>
          <p className="text-xs text-muted">
            Every order includes a Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men &amp; Women completely free.
          </p>
        </div>
      </section>

      {/* How to Apply Guide */}
      <section className="bg-surface border border-line rounded-3xl p-8 sm:p-10">
        <h2 className="text-xl sm:text-2xl font-display font-bold text-ink mb-6 text-center">
          How to Redeem Octopus Perfume Coupon Code in 3 Simple Steps
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <span className="w-8 h-8 rounded-full bg-night text-white font-bold text-sm flex items-center justify-center">
              1
            </span>
            <h3 className="font-display font-bold text-base text-ink">Select Your Fragrance</h3>
            <p className="text-xs text-muted">
              Browse our collection of 50ML Eau De Parfums (Overlord, Rhapsody, Mirage, Paradox, Promised, Outlaw) and click &quot;Buy Now&quot;.
            </p>
          </div>
          <div className="space-y-2">
            <span className="w-8 h-8 rounded-full bg-night text-white font-bold text-sm flex items-center justify-center">
              2
            </span>
            <h3 className="font-display font-bold text-base text-ink">Paste Coupon at Checkout</h3>
            <p className="text-xs text-muted">
              In the order summary section on ₹5,000+ carts, paste <strong className="font-mono text-ink">OCTOPUS5</strong> and click &quot;Apply&quot;.
            </p>
          </div>
          <div className="space-y-2">
            <span className="w-8 h-8 rounded-full bg-night text-white font-bold text-sm flex items-center justify-center">
              3
            </span>
            <h3 className="font-display font-bold text-base text-ink">Enjoy Instant Savings</h3>
            <p className="text-xs text-muted">
              Watch your total reduce instantly. Complete payment via UPI, Debit/Credit Card, or NetBanking with zero shipping fee!
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

