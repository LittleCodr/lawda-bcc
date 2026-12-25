import type { Metadata } from "next";
import Link from "next/link";
import {
  Gift,
  Percent,
  ShieldCheck,
  Truck,
  Building2,
  Sparkles,
  CheckCircle2,
  Mail,
} from "lucide-react";
import BulkOrderFormClient from "@/components/BulkOrderFormClient";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title:
    "Bulk Perfume Orders, Corporate Gifting & Wholesale India (Up to 35% OFF) | Octopus Perfumes",
  description:
    "Order authentic sealed Designer, Middle Eastern & Niche perfumes in bulk across India. Unlock up to 35% wholesale discount, complimentary bonus bottles, free 7ML Paradox testers, custom gift packaging, and ITC-eligible GST invoices. Email bulkorders@buyoctopusperfume.in.",
  alternates: {
    canonical: "https://buyoctopusperfume.in/bulk-orders",
  },
  openGraph: {
    title: "Bulk Perfume Orders & Corporate Gifting India | Octopus Perfumes",
    description:
      "Volume discounts up to 35% OFF, complimentary testers & bonus bottles, B2B GST tax invoices, and multi-pincode pan-India delivery.",
    url: "https://buyoctopusperfume.in/bulk-orders",
    type: "website",
  },
};

const BULK_TIERS = [
  {
    badge: "TIER 1 • 10 – 24 BOTTLES",
    title: "Starter Event & Team Lot",
    discount: "12% – 18% OFF",
    subtitle: "Ideal for leadership gifts, birthdays & intimate gatherings",
    perks: [
      "Extra 12%–18% volume savings below listed store prices",
      "1 complimentary 7ML Paradox EDP tester with every bottle",
      "Free insured pan-India express delivery",
      "Official GST invoice with batch-verified original sealed cartons",
    ],
  },
  {
    badge: "TIER 2 • 25 – 99 BOTTLES",
    title: "Corporate & Wedding Trousseau",
    discount: "20% – 28% OFF",
    subtitle: "Most popular for Diwali hampers, weddings & client gifting",
    highlighted: true,
    perks: [
      "Massive 20%–28% bulk savings across Designer & Middle Eastern brands",
      "2 complimentary bonus bottles / deluxe miniatures per 25 units ordered",
      "Free custom gift sleeve ribbons & printed greeting cards",
      "Free 7ML Paradox tester on every unit + split multi-pincode dispatch",
    ],
  },
  {
    badge: "TIER 3 • 100+ BOTTLES",
    title: "Wholesale & Enterprise Supply",
    discount: "Up to 35% OFF",
    subtitle: "Designed for boutiques, hospitality & pan-India enterprises",
    perks: [
      "Maximum wholesale slab pricing (up to 35% OFF MRP across houses)",
      "Complimentary Fragrance Discovery Box + multiple full-size freebie bottles",
      "Dedicated Wholesale Concierge Manager (bulkorders@buyoctopusperfume.in)",
      "Priority warehouse allocation + full GST Input Tax Credit invoice",
    ],
  },
];

export default function BulkOrdersPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Bulk Perfume Orders, Corporate Gifting & Wholesale | Octopus Perfumes",
    url: "https://buyoctopusperfume.in/bulk-orders",
    description:
      "Bulk perfume ordering, corporate gifting, wedding favors, and B2B wholesale supply across India with tiered discounts, free bonus bottles/testers, and GST invoicing.",
    publisher: {
      "@type": "Organization",
      name: "Octopus Perfumes",
      email: "bulkorders@buyoctopusperfume.in",
      url: "https://buyoctopusperfume.in",
    },
  };

  return (
    <div className="bg-[#FAF9F6] min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Luxury Dark Hero */}
      <section className="bg-[#141210] text-white border-b border-[#2E2A25]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <nav aria-label="Breadcrumb" className="text-xs text-[#9E978D] mb-6 flex items-center gap-2">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#D4AF7A] font-medium">Bulk &amp; Wholesale Orders</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#9A7953]/50 bg-[#221E1A] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#D4AF7A]">
                <Sparkles size={13} /> Up to 35% OFF + Free Bonus Bottles &amp; Testers
              </span>

              <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight leading-tight text-white">
                Bulk Perfume Orders, Corporate Gifting &amp; Wedding Favors
              </h1>

              <p className="text-sm sm:text-base text-[#C8C2B8] leading-relaxed max-w-2xl">
                Unlock exclusive wholesale slabs, complimentary full-size bonus bottles, free 7ML French-oil testers on every unit, custom gift cards, and ITC-eligible GST billing across 16,400+ original factory-sealed fragrances from Lattafa, Rasasi, Armaf, Afnan, Ahmed Al Maghribi, Dior, Armani, and more.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#bulk-quote-form"
                  className="inline-flex items-center justify-center rounded-lg bg-[#9A7953] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.15em] text-white hover:bg-[#B08D63] transition-colors"
                >
                  Request Custom Bulk Quote
                </a>
                <a
                  href="mailto:bulkorders@buyoctopusperfume.in"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3.5 text-xs font-semibold text-white hover:border-[#D4AF7A] hover:text-[#D4AF7A] transition-colors"
                >
                  <Mail size={14} /> bulkorders@buyoctopusperfume.in
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              {[
                {
                  icon: Percent,
                  title: "Up to 35% OFF",
                  desc: "Tiered volume savings starting from just 10 bottles",
                },
                {
                  icon: Gift,
                  title: "Free Bonus Bottles",
                  desc: "Complimentary miniatures, sample boxes & 7ML testers",
                },
                {
                  icon: Building2,
                  title: "B2B GST Billing",
                  desc: "Clean HSN-compliant GST tax invoice for input tax credit",
                },
                {
                  icon: Truck,
                  title: "Multi-City Delivery",
                  desc: "Consolidated or split doorstep delivery across India",
                },
              ].map((perk) => {
                const Icon = perk.icon;
                return (
                  <div
                    key={perk.title}
                    className="rounded-[14px] border border-[#2C2824] bg-[#1C1917] p-4 sm:p-5"
                  >
                    <Icon size={20} className="text-[#D4AF7A] mb-2.5" />
                    <p className="font-serif text-base font-semibold text-white">{perk.title}</p>
                    <p className="text-xs text-[#A8A29A] mt-1 leading-relaxed">{perk.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Volume Discount & Freebie Tiers */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A7953] mb-2">
            Transparent Volume Pricing &amp; Complimentary Perks
          </p>
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#141210]">
            Bigger Quantities, Deeper Discounts &amp; Extra Freebies
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          {BULK_TIERS.map((tier) => (
            <div
              key={tier.badge}
              className={`rounded-[18px] p-6 sm:p-7 flex flex-col justify-between border ${
                tier.highlighted
                  ? "bg-[#141210] text-white border-[#9A7953] shadow-lg"
                  : "bg-white text-[#141210] border-[#E8E6E1]"
              }`}
            >
              <div>
                <span
                  className={`inline-block text-[10px] font-bold uppercase tracking-[0.16em] px-2.5 py-1 rounded ${
                    tier.highlighted
                      ? "bg-[#9A7953]/25 text-[#D4AF7A]"
                      : "bg-[#FAF7F0] text-[#9A7953]"
                  }`}
                >
                  {tier.badge}
                </span>
                <h3 className="font-serif text-xl font-semibold mt-3">{tier.title}</h3>
                <p
                  className={`text-2xl sm:text-3xl font-bold mt-2 ${
                    tier.highlighted ? "text-[#D4AF7A]" : "text-[#9A7953]"
                  }`}
                >
                  {tier.discount}
                </p>
                <p
                  className={`text-xs mt-1.5 pb-4 border-b ${
                    tier.highlighted
                      ? "text-[#B5B0A8] border-[#2D2925]"
                      : "text-[#6E6A63] border-[#F0EEE9]"
                  }`}
                >
                  {tier.subtitle}
                </p>

                <ul className="space-y-2.5 mt-4 text-xs sm:text-sm">
                  {tier.perks.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2
                        size={16}
                        className={`shrink-0 mt-0.5 ${
                          tier.highlighted ? "text-[#D4AF7A]" : "text-emerald-700"
                        }`}
                      />
                      <span className={tier.highlighted ? "text-[#E8E6E1]" : "text-[#3E3C38]"}>
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="#bulk-quote-form"
                className={`mt-6 inline-flex items-center justify-center rounded-xl py-3 text-xs font-bold uppercase tracking-[0.12em] transition-colors ${
                  tier.highlighted
                    ? "bg-[#9A7953] text-white hover:bg-[#B08D63]"
                    : "border border-[#141210] text-[#141210] hover:bg-[#141210] hover:text-white"
                }`}
              >
                Lock This Slab &rarr;
              </a>
            </div>
          ))}
        </div>

        {/* Full Bulk Order Form */}
        <BulkOrderFormClient />

        {/* Authenticity Trust Note */}
        <div className="mt-10 rounded-[16px] border border-[#E8E6E1] bg-white p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck size={22} className="text-[#9A7953] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-[#141210]">
                100% Original Cellophane-Sealed Stock · Verifiable Batch Codes
              </p>
              <p className="text-xs text-[#5C5954] mt-0.5">
                Every bottle ships factory sealed with batch-matched boxes and GST invoice. Questions or custom spreadsheets? Write directly to{" "}
                <a href="mailto:bulkorders@buyoctopusperfume.in" className="font-semibold text-[#9A7953] underline">
                  bulkorders@buyoctopusperfume.in
                </a>
                .
              </p>
            </div>
          </div>
          <Link
            href="/pages/about-us"
            className="text-xs font-bold uppercase tracking-wider text-[#141210] underline shrink-0"
          >
            View Authenticity Certificates &rarr;
          </Link>
        </div>
      </section>
    </div>
  );
}
