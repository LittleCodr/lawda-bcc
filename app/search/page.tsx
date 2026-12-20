import type { Metadata } from "next";
import { Suspense } from "react";
import SearchPageClient from "@/components/SearchPageClient";

export const metadata: Metadata = {
  title: "Search Perfumes & Fragrance Houses | Octopus Perfumes",
  description:
    "Search over 16,000 authentic designer, niche, and Middle Eastern fragrances by house, note, concentration, or bottle size.",
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white min-h-screen py-16 text-center text-sm text-[#777777]">
          Loading catalog search...
        </div>
      }
    >
      <SearchPageClient />
    </Suspense>
  );
}
