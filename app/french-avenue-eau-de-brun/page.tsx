import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAllPerfumeSummaries,
  getProductByHandle,
  toGridSummary,
  toProductSummary,
} from "@/lib/catalog";
import {
  CANONICAL_ORIGIN,
  STANDARD_RETURN_POLICY,
  STANDARD_SHIPPING_DETAILS,
  buildProductJsonLd,
  toAbsoluteAssetUrl,
} from "@/lib/seo";
import FrenchAvenueEauDeBrunClient, {
  type BrunFaqItem,
  type BrunSiblingCard,
} from "@/components/FrenchAvenueEauDeBrunClient";

export const revalidate = false;

const PAGE_URL = `${CANONICAL_ORIGIN}/french-avenue-eau-de-brun`;
const MAIN_IMG =
  "/images/french-avenue-eau-de-brun/eau-de-brun-french-avenue-main-bottle.webp";

export const metadata: Metadata = {
  title:
    "Buy French Avenue Eau De Brun 100ml EDP in India (₹3,900) | Octopus Perfumes",
  description:
    "Shop original French Avenue Eau De Brun 100ml Eau de Parfum in India for ₹3,900 at Octopus Perfumes. Brighter sunlit Oriental Citrus chapter to Liquid Brun with bergamot, blood orange, cardamom, orange blossom, akigalawood & warm amber. Free pan-India shipping.",
  keywords: [
    "French Avenue Eau De Brun",
    "Eau De Brun price India",
    "Buy French Avenue Eau De Brun online India",
    "French Avenue Eau De Brun 100ml",
    "Eau De Brun vs Liquid Brun",
    "Fragrance World Eau De Brun India",
    "French Avenue perfumes India",
    "Eau De Brun unisex perfume ₹3900",
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "French Avenue Eau De Brun 100ml EDP – ₹3,900 | Octopus Perfumes India",
    description:
      "Worn in the Light: French Avenue Eau De Brun 100ml Eau de Parfum blends zesty blood orange & bergamot with cardamom, lavender, akigalawood, amber & vanilla. Original sealed stock in India.",
    url: PAGE_URL,
    siteName: "Octopus Perfumes",
    images: [
      {
        url: MAIN_IMG,
        width: 3335,
        height: 5000,
        alt: "French Avenue Eau De Brun Eau de Parfum 100ml bottle",
      },
      {
        url: "/images/french-avenue-eau-de-brun/eau-de-brun-french-avenue-poster.webp",
        width: 3335,
        height: 5000,
        alt: "French Avenue Eau De Brun 100ml sealed box and bottle",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "French Avenue Eau De Brun 100ml EDP (₹3,900) | Octopus Perfumes India",
    description:
      "Brighter everyday companion to Liquid Brun with bergamot, blood orange, cardamom, akigalawood & dry amber. Free pan-India delivery.",
    images: [MAIN_IMG],
  },
};

const BRUN_FAQS: BrunFaqItem[] = [
  {
    q: "What does French Avenue Eau De Brun smell like?",
    a: "Eau De Brun opens bright and aromatic with bergamot, lemon, blood orange, cardamom, and cinnamon before revealing an airy floral-woody heart of orange blossom, lavender, tonka bean, akigalawood, and Rosyfolia, drying down into dry amber, vanilla, skin musk, Mahonial, and Ebelia.",
  },
  {
    q: "How is Eau De Brun different from Liquid Brun?",
    a: "Liquid Brun (2021) is dense, warm, and gourmand-forward around vanilla, cinnamon, and amber praline suited mostly for winter or cooler evenings. Eau De Brun shares that familiar sunlit bottle shape and golden warmth but lifts the opening with sparkling blood orange, bergamot, lemon, lavender, and woody akigalawood—making it balanced and wearable across Indian mornings, offices, and transitional humidity.",
  },
  {
    q: "What is the price of French Avenue Eau De Brun in India?",
    a: "French Avenue Eau De Brun 100ml Eau de Parfum is priced at ₹3,900 at Octopus Perfumes, inclusive of all taxes and complimentary pan-India express shipping.",
  },
  {
    q: "Is Eau De Brun suitable for men, women, or unisex wear?",
    a: "Eau De Brun is composed as a balanced Unisex fragrance in the Oriental Citrus family. Its crisp citrus and lavender top paired with smooth vanilla-amber dry-down sits comfortably on both men and women.",
  },
  {
    q: "Can I wear French Avenue Eau De Brun in Indian summer and office AC environments?",
    a: "Yes. Unlike heavier winter-only sweet amber perfumes, Eau De Brun's bergamot, lemon, blood orange, and clean akigalawood nuances make it ideal for air-conditioned workplaces, daytime outings, and pleasant evenings throughout the year.",
  },
  {
    q: "What is the bottle size and concentration of Eau De Brun?",
    a: "Each retail bottle contains 100ml of Eau de Parfum (EDP), bearing official French Avenue / Fragrance World barcode EAN 6298042004856 and SKU 10835.",
  },
  {
    q: "How can I verify that Eau De Brun sold on Octopus Perfumes is 100% original?",
    a: "Octopus Perfumes ships factory cellophane-sealed retail bottles bearing original manufacturer branding and EAN-13 barcode 6298042004856 printed on packaging. Refunds and general returns are not applicable; damaged or faulty items upon delivery are eligible for replacement exchange.",
  },
  {
    q: "How fast is shipping and what payment methods work in India?",
    a: "Prepaid orders placed via Razorpay (UPI, Credit/Debit Cards, NetBanking, Wallets) qualify for complimentary pan-India delivery. Ready stock delivers in 2–5 business days, while certain imported or sourced bottles may take up to 90 days.",
  },
];

export default function FrenchAvenueEauDeBrunPage() {
  const product = getProductByHandle("french-avenue-eau-de-brun");
  if (!product) {
    notFound();
  }

  const summary = toGridSummary(toProductSummary(product));

  const liquidBrun = getProductByHandle(
    "french-avenue-liquid-brun-eau-de-parfum-for-unisex"
  );
  const liquidBrunLe = getProductByHandle(
    "french-avenue-liquid-brun-limited-edition"
  );

  const siblings: BrunSiblingCard[] = [
    {
      name: "Liquid Brun EDP",
      handle: liquidBrun?.handle || "french-avenue-liquid-brun-eau-de-parfum-for-unisex",
      tag: "2021 Original",
      price: liquidBrun?.price || 3399,
      size: "100ml Eau de Parfum",
      summary:
        "The signature warm vanilla-cinnamon, orange blossom, guaiac wood, and praline powerhouse built for crisp nights and winter evenings.",
      image:
        liquidBrun?.images?.[0]?.src ||
        "https://cdn.shopify.com/s/files/1/0572/8183/9279/files/Generated_Image_November_07_2025_-_8_01PM_2026-01-12_08_33_43_586436_png.jpg?v=1768207163",
    },
    {
      name: "Liquid Brun Limited Edition",
      handle: liquidBrunLe?.handle || "french-avenue-liquid-brun-limited-edition",
      tag: "Single-Batch 150ml",
      price: liquidBrunLe?.price || 4500,
      size: "150ml Extrait de Parfum",
      summary:
        "Elevated oil concentration inside a 150ml collector flacon producing deeper, spiced amber-vanilla density for special occasions.",
      image:
        liquidBrunLe?.images?.[0]?.src ||
        "https://cdn.shopify.com/s/files/1/0572/8183/9279/files/Untitleddesign_74.png?v=1780678786",
    },
    {
      name: "Eau De Brun EDP",
      handle: product.handle,
      tag: "2026 Release · This Page",
      price: product.price,
      size: "100ml Eau de Parfum",
      summary:
        "The lighter sunlit chapter pairing bergamot, lemon, and blood orange over cardamom, orange blossom, akigalawood, dry amber & vanilla.",
      image: MAIN_IMG,
      isCurrent: true,
    },
  ];

  const allPerfumes = getAllPerfumeSummaries();
  const relatedProducts = allPerfumes
    .filter(
      (p) =>
        p.brandSlug === "french-avenue" &&
        p.handle !== product.handle &&
        p.available
    )
    .slice(0, 12)
    .map(toGridSummary);

  const productSchema = buildProductJsonLd(product);

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: CANONICAL_ORIGIN },
      {
        "@type": "ListItem",
        position: 2,
        name: "French Avenue",
        item: `${CANONICAL_ORIGIN}/brands/french-avenue`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Eau De Brun 100ml EDP",
        item: PAGE_URL,
      },
    ],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: BRUN_FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const brunTrilogySchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "The French Avenue Brun Fragrance Trilogy",
    numberOfItems: siblings.length,
    itemListElement: siblings.map((s, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      item: {
        "@type": "Product",
        name: s.name,
        url: s.isCurrent
          ? PAGE_URL
          : `${CANONICAL_ORIGIN}/products/${s.handle}`,
        image: toAbsoluteAssetUrl(s.image),
        offers: {
          "@type": "Offer",
          priceCurrency: "INR",
          price: Number(s.price).toFixed(2),
          availability: "https://schema.org/InStock",
          shippingDetails: STANDARD_SHIPPING_DETAILS,
          hasMerchantReturnPolicy: STANDARD_RETURN_POLICY,
        },
      },
    })),
  };

  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: PAGE_URL,
    name: "Buy French Avenue Eau De Brun 100ml EDP in India (₹3,900) | Octopus Perfumes",
    inLanguage: "en-IN",
    description:
      "Official retail product page for French Avenue Eau De Brun 100ml Eau de Parfum in India, priced at ₹3,900 with full fragrance note breakdown and free pan-India express shipping.",
    about: {
      "@type": "Thing",
      name: "French Avenue Eau De Brun Eau de Parfum",
    },
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "h2"],
    },
  };

  const schemas = [
    productSchema,
    breadcrumbSchema,
    faqSchema,
    brunTrilogySchema,
    webPageSchema,
  ];

  return (
    <>
      {schemas.map((schemaObj, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaObj) }}
        />
      ))}

      <FrenchAvenueEauDeBrunClient
        product={product}
        summary={summary}
        siblings={siblings}
        faqs={BRUN_FAQS}
        relatedProducts={relatedProducts}
      />
    </>
  );
}
