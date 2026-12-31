"use client";

import { useState } from "react";
import ShimmerImage from "@/components/ShimmerImage";
import Link from "next/link";
import { ChevronDown, ExternalLink } from "@/components/icons";
import { formatPriceINR, getOfficialBuyOctopusUrl } from "@/lib/catalog-types";

interface Perfume {
  id: number;
  title: string;
  handle: string;
  brand: string;
  collaborator: string;
  volume: string;
  concentration: string;
  inspiredBy: string;
  gender: string;
  tagline: string;
  scentStory: string;
  price: number;
  compareAtPrice: number;
  discountPercent: number;
  notes: {
    top: string;
    heart: string;
    base: string;
  };
  goodToKnow: string[];
  images: {
    url?: string;
    localPath?: string;
    local_src?: string;
    src?: string;
    alt?: string;
    type?: string;
  }[];
  sku: string;
  rating: {
    value: number;
    count: number;
  };
}

interface HarshBeniwalPerfumesClientProps {
  perfumes: Perfume[];
}

export default function HarshBeniwalPerfumesClient({ perfumes }: HarshBeniwalPerfumesClientProps) {
  const [filter, setFilter] = useState<string>("all");
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const filteredPerfumes = perfumes.filter((p) => {
    if (filter === "all") return true;
    if (filter === "him") return p.gender.toLowerCase().includes("him");
    if (filter === "her") return p.gender.toLowerCase().includes("her");
    if (filter === "unisex") return p.gender.toLowerCase().includes("unisex");
    return true;
  });

  const faqs = [
    {
      q: "What makes the Octopus Perfume signature collection unique?",
      a: "Octopus Perfume is our official in-house signature line of 9 fine fragrances. Each 50ml EDP fragrance has been specially formulated to deliver luxury niche accords crafted for Indian weather conditions with supreme longevity.",
    },
    {
      q: "What is the concentration and oil percentage of these perfumes?",
      a: "All Octopus Perfumes are formulated as Eau De Parfum (EDP) with 25%+ high fragrance oil concentration, providing 12+ hours of consistent projection and refined sillage.",
    },
    {
      q: "What luxury fragrances are these perfumes inspired by?",
      a: "The collection includes accords inspired by the world's most sought-after niche fragrances: Overlord (Sauvage), Promised (Baccarat Rouge 540), Somersault (Louis Vuitton Imagination), Mirage (Louis Vuitton Ombre Nomade), Outlaw (Tom Ford Ombre Leather), Your Move (Tom Ford Oud Wood), Rhapsody (Maison Margiela Jazz Club), Paradox (LV Les Sables Roses), and Darling (Miss Dior).",
    },
    {
      q: "Are Octopus Perfumes safe on sensitive skin?",
      a: "Yes. All formulations are IFRA compliant, dermatologically tested, non-staining, cruelty-free, and blended with premium imported fragrance oils.",
    },
    {
      q: "What is the shipping time and payment options?",
      a: "We provide Free Pan-India Express Delivery within 2 to 5 business days. All orders are processed with 100% secure online prepaid payments (UPI, Cards, NetBanking).",
    },
  ];

  return (
    <div className="space-y-16">
      {/* Category Filter Pills (Airbnb Category Strip) */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
        <div>
          <h2 className="text-[22px] font-semibold text-ink tracking-tight">
            The Complete 50ML EDP Lineup
          </h2>
          <p className="text-[14px] text-muted mt-1">
            Showing all {filteredPerfumes.length} official niche fragrances by Octopus Perfume
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "All Perfumes" },
            { id: "him", label: "For Him" },
            { id: "her", label: "For Her" },
            { id: "unisex", label: "Unisex Favorites" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-full text-[13px] font-medium transition-all cursor-pointer ${
                filter === tab.id
                  ? "bg-night text-white border border-ink"
                  : "bg-canvas text-ink border border-line-strong hover:border-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid (Airbnb 3-Column / 4-Column Layout) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredPerfumes.map((perfume) => {
          const primaryImg = perfume.images?.[0]?.local_src || perfume.images?.[0]?.localPath || perfume.images?.[0]?.url || "/logo.png";
          const secondaryImg = perfume.images?.[1]?.local_src || perfume.images?.[1]?.localPath || perfume.images?.[1]?.url || primaryImg;
          return (
            <article
              key={perfume.handle}
              className="group flex flex-col relative"
            >
              {/* Photo */}
              <div className="relative aspect-[4/3] rounded-[14px] overflow-hidden bg-surface group-hover:shadow-airbnb-hover transition-shadow duration-300">
                <div className="absolute top-3 right-3 z-20">
                  <span className="text-xs font-medium bg-canvas text-ink px-2.5 py-0.5 rounded-full shadow-xs">
                    {perfume.gender}
                  </span>
                </div>

                <Link
                  href={`/harsh-beniwal/octopus/perfumes/${perfume.handle}`}
                  className="block w-full h-full"
                >
                  <ShimmerImage
                    src={primaryImg}
                    alt={`${perfume.title} - Octopus Perfume EDP`}
                    loading="lazy"
                    sizes="(min-width: 1200px) 33vw, (min-width: 768px) 50vw, 92vw"
                    className="w-full h-full object-cover group-hover:scale-105 transition-[scale] duration-300"
                  />
                </Link>

                {/* Quick Official Buy CTA Bar (Desktop) */}
                <div className="absolute inset-x-3 bottom-3 translate-y-[150%] group-hover:translate-y-0 group-focus-within:translate-y-0 transition-[translate] duration-200 z-20 hidden sm:block">
                  <a
                    href={getOfficialBuyOctopusUrl(perfume.handle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-night hover:bg-brand-ink active:scale-95 text-white py-2.5 rounded-[8px] text-[13px] font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <span>Buy on BuyOctopus.com</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>

              {/* Meta Content */}
              <div className="mt-3 flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <Link href={`/harsh-beniwal/octopus/perfumes/${perfume.handle}`} className="flex-1 truncate">
                    <h3 className="text-[15px] font-semibold text-ink hover:text-brand-ink transition-colors truncate">
                      {perfume.title}
                      {perfume.handle === "somersault" ? " (Summer Salt)" : ""}
                    </h3>
                  </Link>
                  <span className="text-xs font-semibold text-brand-ink shrink-0">
                    50ML EDP
                  </span>
                </div>

                <p className="text-[13px] text-muted truncate">
                  Inspired by {perfume.inspiredBy}
                </p>

                <p className="text-[13px] text-muted truncate">
                  25%+ French Oils • 12H Longevity
                </p>

                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-[15px] font-semibold text-ink">
                    {formatPriceINR(perfume.price)}
                  </span>
                  <span className="text-[13px] text-muted">total</span>
                  <span className="text-[12px] text-brand-ink font-medium ml-auto">
                    Save {perfume.discountPercent}%
                  </span>
                </div>

                {/* Mobile Direct Action Buttons */}
                <div className="mt-2.5 flex items-center gap-2 sm:hidden">
                  <a
                    href={getOfficialBuyOctopusUrl(perfume.handle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-night active:bg-brand-ink text-white py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-xs"
                  >
                    <span>Buy on BuyOctopus</span>
                    <ExternalLink size={13} />
                  </a>
                  <Link
                    href={`/harsh-beniwal/octopus/perfumes/${perfume.handle}`}
                    className="px-3.5 py-2 bg-canvas text-ink border border-line-strong rounded-lg text-xs font-semibold active:scale-95 transition-all text-center"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Brand & Quality Highlights Section (Airbnb Host Card / Editorial Band) */}
      <section className="bg-surface border border-line rounded-[16px] p-8 md:p-12 text-ink">
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <span className="text-[12px] font-semibold text-brand-ink">
            Formulation Standard
          </span>
          <h2 className="text-[26px] md:text-[30px] font-semibold text-ink">
            Why Octopus Perfume Stands Apart
          </h2>
          <p className="text-[15px] text-muted leading-relaxed">
            Every bottle is blended with imported French absolute perfume oils, macerated for maximum depth, and bottled at 25%+ Eau De Parfum concentration to withstand humid Indian conditions with 12+ hours of consistent sillage.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-10 pt-10 border-t border-line-strong text-center">
          <div className="space-y-1">
            <div className="text-[28px] font-bold text-ink">25%+</div>
            <div className="text-[13px] font-semibold text-ink">Oil Concentration</div>
            <div className="text-[12px] text-muted">Eau De Parfum grade</div>
          </div>
          <div className="space-y-1">
            <div className="text-[28px] font-bold text-ink">12+ Hrs</div>
            <div className="text-[13px] font-semibold text-ink">Projection & Sillage</div>
            <div className="text-[12px] text-muted">All-day wear guarantee</div>
          </div>
          <div className="space-y-1">
            <div className="text-[28px] font-bold text-ink">IFRA</div>
            <div className="text-[13px] font-semibold text-ink">Certified Safe</div>
            <div className="text-[12px] text-muted">Dermatologically clean</div>
          </div>
          <div className="space-y-1">
            <div className="text-[28px] font-bold text-ink">100% Free</div>
            <div className="text-[13px] font-semibold text-ink">Naseem Aqua 10ML Decant</div>
            <div className="text-[12px] text-muted">Included with every order</div>
          </div>
        </div>
      </section>

      {/* FAQ Section (Airbnb Clean Accordion Style) */}
      <section className="max-w-3xl mx-auto space-y-6 pt-6">
        <div className="text-left space-y-1 pb-4 border-b border-line">
          <h2 className="text-[22px] font-semibold text-ink">
            Frequently Asked Questions
          </h2>
          <p className="text-[14px] text-muted">
            Everything you need to know about ordering Octopus Perfume perfumes
          </p>
        </div>

        <div className="divide-y divide-line">
          {faqs.map((faq, idx) => (
            <div key={idx} className="py-4">
              <button
                onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                className="w-full text-left flex items-center justify-between gap-4 font-medium text-[16px] text-ink hover:text-brand-ink transition-colors cursor-pointer py-1"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  size={18}
                  className={`text-muted transition-transform duration-200 shrink-0 ${
                    activeFaq === idx ? "rotate-180 text-ink" : ""
                  }`}
                />
              </button>
              {activeFaq === idx && (
                <div className="pt-3 pb-2 text-[14px] text-muted leading-relaxed">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
