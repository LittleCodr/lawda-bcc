import type { Metadata } from "next";
import Link from "next/link";
import { getBrandSummaries } from "@/lib/catalog";
import BrandDirectoryClient from "@/components/BrandDirectoryClient";

export const metadata: Metadata = {
  title: "All Luxury & Middle Eastern Perfume Brands A–Z | Octopus Perfumes India",
  description:
    "Explore 430+ original fragrance houses: Lattafa, Rasasi, Afnan, Christian Dior, Hermès, Tom Ford, Creed, Xerjoff, Parfums de Marly & Octopus Perfume.",
  alternates: {
    canonical: "https://buyoctopusperfume.in/brands",
  },
};

export default function BrandsPage() {
  const brands = getBrandSummaries();

  return (
    <div className="bg-canvas min-h-screen py-10 sm:py-14">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-muted mb-5 flex items-center gap-2">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <span className="text-ink font-medium">Brands A–Z</span>
        </nav>

        <header className="pb-8 border-b border-line mb-8 max-w-3xl">
          <p className="text-xs font-semibold text-brand-ink mb-1.5">
            {brands.length} Curated Houses
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-ink leading-tight mb-3">
            Fragrance Houses &amp; Brands A–Z
          </h1>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            Browse every designer maison, Gulf extrait house, niche perfumery, and our Octopus Perfume collection stocked in sealed original bottles.
          </p>
        </header>

        <BrandDirectoryClient brands={brands} />
      </div>
    </div>
  );
}
