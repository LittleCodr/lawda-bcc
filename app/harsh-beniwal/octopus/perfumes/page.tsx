import { Metadata } from "next";
import Link from "next/link";
import { Sparkles, CheckCircle2 } from "lucide-react";
import HarshBeniwalPerfumesClient from "@/components/HarshBeniwalPerfumesClient";
import scrapedPerfumes from "@/harsh-beniwal/octopus/perfumes/scraped_products.json";
import {
  CANONICAL_ORIGIN,
  STANDARD_RETURN_POLICY,
  STANDARD_SHIPPING_DETAILS,
  toAbsoluteAssetUrl,
} from "@/lib/seo";

const PAGE_URL = `${CANONICAL_ORIGIN}/harsh-beniwal/octopus/perfumes`;

// Pure Static Site Generation (SSG)
export const revalidate = false;

export const metadata: Metadata = {
  title: "Octopus Perfume by Harsh Beniwal | Official 50ML EDP Store & Prices India",
  description:
    "Buy 100% original Octopus Perfumes by Harsh Beniwal in India: Somersault (Summer Salt), Overlord, Outlaw, Mirage, Paradox, Promised, Rhapsody, Your Move & Darling 50ML EDPs with 25%+ French fragrance oils and free pan-India shipping.",
  keywords: [
    "octopus perfume",
    "buy octopus perfume",
    "harsh beniwal perfume",
    "octopus harsh beniwal website",
    "octopus somersault perfume",
    "octopus summersalt",
    "octopus outlaw perfume",
    "octopus mirage perfume",
    "octopus overlord perfume",
    "octopus promised perfume",
    "octopus darling perfume",
    "octopus paradox perfume",
    "octopus rhapsody perfume",
    "octopus your move perfume",
    "octopus perfume coupon code OCTOPUS5",
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: "Octopus Perfume by Harsh Beniwal | Official 50ML EDP Store",
    description:
      "Shop authentic 50ML Eau de Parfums by Harsh Beniwal × Octopus: Somersault, Overlord, Outlaw, Mirage, Paradox, Promised, Rhapsody, Your Move & Darling. Free India delivery.",
    url: PAGE_URL,
    siteName: "Octopus Perfumes",
    images: [
      {
        url: "/harsh-beniwal/octopus/perfumes/images/overlord_box.png",
        width: 1200,
        height: 1200,
        alt: "Octopus Perfumes by Harsh Beniwal",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Octopus Perfume by Harsh Beniwal | Official 50ML EDP Store",
    description:
      "Shop original Octopus Perfumes by Harsh Beniwal (25%+ French fragrance oils, 50ML EDP) with free pan-India express delivery.",
    images: ["/harsh-beniwal/octopus/perfumes/images/overlord_box.png"],
  },
};

interface ScrapedHBPerfume {
  id: number;
  title: string;
  handle: string;
  price: number;
  sku?: string;
  tagline?: string;
  descriptionText?: string;
  images?: Array<{ url?: string; src?: string; local_src?: string; localPath?: string }>;
}

export default function HarshBeniwalPerfumesPage() {
  const perfumes = scrapedPerfumes as ScrapedHBPerfume[];

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Octopus Perfumes Collection by Harsh Beniwal",
    description:
      "The 9 signature 50ML Eau De Parfum fragrances by Octopus Perfumes and Harsh Beniwal.",
    numberOfItems: perfumes.length,
    itemListElement: perfumes.map((perfume, index) => {
      const productUrl = `${CANONICAL_ORIGIN}/harsh-beniwal/octopus/perfumes/${perfume.handle}`;
      const rawImg =
        perfume.images?.[0]?.local_src ||
        perfume.images?.[0]?.localPath ||
        perfume.images?.[0]?.src ||
        perfume.images?.[0]?.url ||
        "/harsh-beniwal/octopus/perfumes/images/overlord_box.png";
      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Product",
          name: `Octopus ${perfume.title} 50ML EDP`,
          url: productUrl,
          image: toAbsoluteAssetUrl(rawImg),
          description: perfume.tagline || perfume.descriptionText,
          ...(perfume.sku ? { sku: perfume.sku } : {}),
          brand: {
            "@type": "Brand",
            name: "Octopus Perfumes by Harsh Beniwal",
          },
          offers: {
            "@type": "Offer",
            url: productUrl,
            priceCurrency: "INR",
            price: Number(perfume.price).toFixed(2),
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: {
              "@type": "Organization",
              name: "Octopus Perfumes",
              url: CANONICAL_ORIGIN,
            },
            shippingDetails: STANDARD_SHIPPING_DETAILS,
            hasMerchantReturnPolicy: STANDARD_RETURN_POLICY,
          },
        },
      };
    }),
  };

  const breadcrumbsSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: CANONICAL_ORIGIN,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Harsh Beniwal Octopus Perfumes",
        item: PAGE_URL,
      },
    ],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Which fragrances are in the Octopus Perfumes by Harsh Beniwal collection?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The 9 signature 50ML Eau de Parfums in the Octopus × Harsh Beniwal line are Somersault (often searched as Summer Salt), Overlord, Outlaw, Mirage, Paradox, Promised, Rhapsody, Your Move, and Darling.",
        },
      },
      {
        "@type": "Question",
        name: "What is the concentration of Octopus Perfumes?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Every Octopus Perfumes by Harsh Beniwal bottle is formulated as a 50ML Eau De Parfum (EDP) with 25%+ imported French fragrance oils crafted to hold structure in Indian climate conditions.",
        },
      },
      {
        "@type": "Question",
        name: "What is the price of Octopus Perfumes in India?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Octopus 50ML EDP bottles range from ₹799 (Rhapsody) and ₹849 (Darling) up to ₹1,899 (Somersault), with complimentary pan-India shipping and automatic bundle tiers of 3% off on 2 bottles, 5% off on 3+, plus coupon OCTOPUS5 (5% off ₹5,000+).",
        },
      },
      {
        "@type": "Question",
        name: "Where can I buy original Octopus Perfumes by Harsh Beniwal?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `Authentic factory-sealed Octopus Perfumes ship directly from ${CANONICAL_ORIGIN} with a complimentary 7ML Paradox EDP pocket spray and damaged/faulty product exchange protection (no refunds or general returns).`,
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <main className="min-h-screen bg-[#fafaf9] text-stone-900 pt-6 pb-24">
        <section className="relative overflow-hidden bg-gradient-to-b from-[#141210] via-[#1a1714] to-[#25201b] text-white py-16 md:py-24 px-6 md:px-12 border-b border-amber-900/30">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent pointer-events-none" />

          <div className="max-w-6xl mx-auto relative z-10 text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold uppercase tracking-widest backdrop-blur-md">
              <Sparkles size={13} className="text-amber-400" />
              Official Signature Series · 9 EDPs
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-stone-50 max-w-4xl mx-auto leading-tight">
              Octopus Perfumes{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200">
                By Harsh Beniwal
              </span>
            </h1>

            <p className="max-w-2xl mx-auto text-base sm:text-lg text-stone-300 font-normal leading-relaxed">
              Explore all 9 original 50ML Eau De Parfum editions crafted with 25%+ imported French fragrance oils—including Somersault (Summer Salt), Overlord, Outlaw, Mirage, Paradox, Promised, Rhapsody, Your Move &amp; Darling.
            </p>

            <div className="inline-flex flex-wrap items-center justify-center gap-4 sm:gap-8 pt-4 text-xs font-semibold uppercase tracking-wider text-amber-200/90">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-amber-400" /> 25%+ French Oil EDP
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-amber-400" /> Free 7ML Paradox Tester
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-amber-400" /> Free Pan-India Shipping
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-amber-400" /> 7-Day Sealed Returns
              </span>
            </div>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-6 md:px-12 pt-10">
          <nav className="flex items-center gap-2 text-xs font-medium text-stone-500 mb-6">
            <Link href="/" className="hover:text-amber-800 transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/brands" className="hover:text-amber-800 transition-colors">
              Brands
            </Link>
            <span>/</span>
            <span className="text-stone-900 font-semibold">
              Harsh Beniwal Octopus Perfumes
            </span>
          </nav>

          {/* Direct indexable quick links to every signature fragrance */}
          <div className="mb-8 flex flex-wrap gap-2">
            {perfumes.map((p) => (
              <Link
                key={p.handle}
                href={`/harsh-beniwal/octopus/perfumes/${p.handle}`}
                className="px-3.5 py-1.5 rounded-full bg-white border border-stone-200 hover:border-stone-900 text-xs font-medium text-stone-800 transition-colors"
              >
                Octopus {p.title}
                {p.handle === "somersault" ? " (Summer Salt)" : ""} · ₹{p.price}
              </Link>
            ))}
          </div>

          <HarshBeniwalPerfumesClient perfumes={scrapedPerfumes} />
        </div>
      </main>
    </>
  );
}
