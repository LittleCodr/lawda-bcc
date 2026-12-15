"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Tag, ArrowUpRight, Check } from "lucide-react";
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
        `Code ${offer.code} copied! Extra ₹${offer.discountAmount.toLocaleString(
          "en-IN"
        )} off will apply at checkout.`
      );
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.success(`Apply code ${offer.code} at checkout!`);
    }
  };

  return (
    <div
      className={`rounded-[12px] overflow-hidden border transition-shadow ${
        dark
          ? "border-rose-400/35 shadow-lg"
          : "border-[#C78F8D] shadow-[0_2px_10px_rgba(184,96,94,0.08)]"
      }`}
      style={{
        background: dark
          ? "linear-gradient(96deg, rgba(190,68,78,0.34) 0%, rgba(130,52,68,0.22) 48%, rgba(24,24,38,0.92) 100%)"
          : "linear-gradient(96deg, #E89695 0%, #F4C3C1 42%, #FCEFEE 76%, #FFFFFF 100%)",
      }}
    >
      {/* Top Row: Get for ₹X + Extra ₹Y Off badge */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleCopyCode}
          className="flex items-center gap-2 text-left cursor-pointer group"
          aria-label={`Copy coupon ${offer.code} to get for ₹${offer.finalPrice.toLocaleString("en-IN")}`}
        >
          <Tag
            size={15}
            className={`shrink-0 ${
              dark ? "text-amber-300" : "text-[#C57D43] fill-[#F5DFC6]"
            }`}
          />
          <span
            className={`text-[13.5px] sm:text-sm font-medium ${
              dark ? "text-[#F3EFEA]" : "text-[#3D2E2E]"
            }`}
          >
            Get for{" "}
            <strong
              className={`text-lg sm:text-[19px] font-bold tabular-nums ml-0.5 ${
                dark ? "text-white" : "text-[#2B1F1F]"
              }`}
            >
              ₹{offer.finalPrice.toLocaleString("en-IN")}
            </strong>
          </span>
        </button>

        <button
          type="button"
          onClick={handleCopyCode}
          className="shrink-0 rounded-[8px] bg-[#3DAE38] hover:bg-[#33972E] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap"
        >
          {offer.label}
        </button>
      </div>

      {/* Dashed Ticket Perforation Line */}
      <div
        className={`mx-3 border-t border-dashed ${
          dark ? "border-rose-300/30" : "border-[#C28684]/65"
        }`}
      />

      {/* Bottom Row: With code CODE + View Eligible Products */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={handleCopyCode}
          className={`inline-flex items-center gap-1.5 font-medium cursor-pointer transition-colors ${
            dark
              ? "text-[#E7DFDA] hover:text-white"
              : "text-[#4D3B3B] hover:text-[#1D1616]"
          }`}
        >
          <span>With code</span>
          <strong
            className={`font-bold tracking-wide uppercase ${
              dark ? "text-amber-300" : "text-[#2B1F1F]"
            }`}
          >
            {offer.code}
          </strong>
          {copied && (
            <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              <Check size={10} /> Copied
            </span>
          )}
        </button>

        <Link
          href={eligibleHref}
          className={`inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline whitespace-nowrap ${
            dark
              ? "text-[#D4CFC7] hover:text-white"
              : "text-[#5C4949] hover:text-[#242424]"
          }`}
        >
          <span>View Eligible Products</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>
    </div>
  );
}
