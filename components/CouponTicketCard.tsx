"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Tag, ArrowUpRight, Check } from "@/components/icons";
import { getBestProductCoupon } from "@/lib/coupon-offers";

interface CouponTicketCardProps {
  unitPrice: number;
  eligibleHref?: string;
  dark?: boolean;
}

export default function CouponTicketCard({
  unitPrice,
  eligibleHref = "/octopus-perfume-coupon-code",
  dark = false,
}: CouponTicketCardProps) {
  const [copied, setCopied] = useState(false);
  const offer = getBestProductCoupon(unitPrice);
  if (!offer) return null;

  const handleCopyCode = () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        void navigator.clipboard.writeText(offer.code);
      }
      if (typeof window !== "undefined") {
        window.localStorage.setItem("octopus_pending_coupon", offer.code);
      }
      setCopied(true);
      toast.success(
        offer.eligibleNow
          ? `Code ${offer.code} copied! Extra ₹${offer.discountAmount.toLocaleString("en-IN")} (5%) off will apply at checkout.`
          : `Code ${offer.code} copied! Apply on orders of ₹${offer.minOrder.toLocaleString("en-IN")}+ for 5% off.`
      );
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.success(`Apply code ${offer.code} at checkout!`);
    }
  };

  return (
    <div
      className={`coupon-glint rounded-[10px] overflow-hidden border transition-shadow ${
        dark
          ? "border-brand-light/30 shadow-lg"
          : "border-line-strong"
      }`}
      style={{
        background: dark
          ? "linear-gradient(100deg, rgba(212,175,122,0.14) 0%, rgba(22,22,36,0.92) 52%, rgba(17,17,25,0.98) 100%)"
          : "linear-gradient(in oklch 100deg, var(--brand-tint), var(--bg-surface) 55%)",
      }}
    >
      {/* Top Row: Get for ₹X + Extra ₹Y Off badge */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleCopyCode}
          className="flex items-center gap-2 text-left cursor-pointer group"
          aria-label={
            offer.eligibleNow
              ? `Copy coupon ${offer.code} to get for ₹${offer.finalPrice.toLocaleString("en-IN")}`
              : `Copy coupon ${offer.code} for extra 5% off on ₹${offer.minOrder.toLocaleString("en-IN")}+ orders`
          }
        >
          <Tag
            size={15}
            className={`shrink-0 ${
              dark ? "text-brand-light" : "text-[color:var(--brand-text)]"
            }`}
          />
          <span
            className={`text-[13.5px] sm:text-sm font-medium ${
              dark ? "text-[#E7E2D8]" : "text-body"
            }`}
          >
            {offer.eligibleNow ? (
              <>
                Get for{" "}
                <strong
                  className={`text-lg sm:text-[19px] font-bold tabular-nums ml-0.5 ${
                    dark ? "text-white" : "text-ink"
                  }`}
                >
                  ₹{offer.finalPrice.toLocaleString("en-IN")}
                </strong>
              </>
            ) : (
              <>
                Extra <strong className={dark ? "text-white" : "text-ink"}>5% Off</strong> on orders{" "}
                <strong className={`tabular-nums ${dark ? "text-white" : "text-ink"}`}>
                  ₹{offer.minOrder.toLocaleString("en-IN")}+
                </strong>
              </>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={handleCopyCode}
          className={`shrink-0 rounded-[6px] px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            dark
              ? "bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-300"
              : "bg-[#2F6F4E] hover:bg-[#25593E] text-white shadow-xs"
          }`}
        >
          {offer.label}
        </button>
      </div>

      {/* Dashed Ticket Perforation Line */}
      <div
        className={`mx-3 border-t border-dashed ${
          dark ? "border-brand-light/25" : "border-line-strong"
        }`}
      />

      {/* Bottom Row: With code CODE + View Eligible Products */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={handleCopyCode}
          className={`inline-flex items-center gap-1.5 font-medium cursor-pointer transition-colors ${
            dark
              ? "text-[#C7C9D1] hover:text-white"
              : "text-body hover:text-ink"
          }`}
        >
          <span>With code</span>
          <strong
            className={`px-2 py-0.5 rounded-[4px] border font-bold ${
              dark
                ? "bg-white/10 border-brand-light/35 text-[#F5DFC6]"
                : "bg-canvas border-line-strong text-ink"
            }`}
          >
            {offer.code}
          </strong>
          {copied && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-[4px] px-1.5 py-0.5 text-xs font-bold text-white ${
                dark ? "bg-emerald-600" : "bg-[#347A54]"
              }`}
            >
              <Check size={10} /> Copied
            </span>
          )}
        </button>

        <Link
          href={eligibleHref}
          className={`inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline whitespace-nowrap ${
            dark
              ? "text-brand-light hover:text-[#F5DFC6]"
              : "text-ink"
          }`}
        >
          <span>View Eligible Products</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>
    </div>
  );
}
