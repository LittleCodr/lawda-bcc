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
import RasasiHawasDiscoveryClient, {
  type DiscoveryFaqItem,
  type HawasFlankerSpec,
} from "@/components/RasasiHawasDiscoveryClient";

export const revalidate = false;

const PAGE_URL = `${CANONICAL_ORIGIN}/rasasi-hawas-discovery-set`;
const OG_IMAGE = "/images/rasasi-hawas-discovery-set/rasasi-hawas-discovery-set-bottle-lineup.webp";

export const metadata: Metadata = {
  title: "Rasasi Hawas Discovery Set – Explore 5 Fragrances | Octopus Perfume",
  description:
    "Buy the curated Rasasi Hawas Series Discovery Set (5 × 5ml Eau de Parfum) at Octopus Perfume India. Sample Hawas For Him, Ice, Black, Fire & Elixir decanted from authentic 100ml Rasasi bottles with free pan-India express shipping.",
  keywords: [
    "Rasasi Hawas Discovery Set",
    "Rasasi Hawas Series Discovery Set",
    "Rasasi Hawas Perfume Set",
    "Rasasi Hawas 5 Perfume Set",
    "Rasasi Hawas Sample Set",
    "Rasasi Hawas Mini Perfumes",
    "Rasasi Hawas Gift Set",
    "Buy Rasasi Hawas Discovery Set India",
    "Rasasi Hawas For Him Ice Black Fire Elixir",
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Rasasi Hawas Discovery Set – Explore 5 Fragrances | Octopus Perfume",
    description:
      "Explore five distinctive Rasasi Hawas Eau de Parfums (For Him, Ice, Black, Fire & Elixir) in 5 × 5ml or 5 × 10ml travel spray vials at Octopus Perfumes India.",
    url: PAGE_URL,
    siteName: "Octopus Perfumes",
    images: [
      {
        url: OG_IMAGE,
        width: 600,
        height: 600,
        alt: "Rasasi Hawas Series Discovery Set featuring five Eau de Parfum bottles",
      },
      {
        url: "/images/rasasi-hawas-discovery-set/rasasi-hawas-discovery-set-five-fragrances.webp",
        width: 1024,
        height: 576,
        alt: "Rasasi Hawas Series Discovery Set editorial studio concept",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rasasi Hawas Discovery Set – Explore 5 Fragrances | Octopus Perfume",
    description:
      "Test all five core Rasasi Hawas EDP scents side by side in India before buying full 100ml bottles.",
    images: [OG_IMAGE],
  },
};

const HAWAS_FLANKERS: HawasFlankerSpec[] = [
  {
    id: "classic",
    name: "Rasasi Hawas For Him",
    subtitle: "The 2015 Modern Aquatic Icon",
    concentration: "Eau de Parfum",
    family: "Aromatic Aquatic",
    accentHex: "#7C3AED",
    badgeText: "Flagship",
    handle: "buy-rasasi-hawas-pour-homme-online",
    bottleImage:
      "https://cdn.shopify.com/s/files/1/0572/8183/9279/files/hawas_website.png?v=1769408345",
    topNotes: ["Apple", "Bergamot", "Lemon", "Cinnamon"],
    middleNotes: ["Watery Notes", "Plum", "Orange Blossom", "Cardamom"],
    baseNotes: ["Ambergris", "Musk", "Driftwood", "Patchouli"],
    character:
      "Balances crisp apple and bergamot with spiced cinnamon plum over warm watery ambergris—vibrant without turning synthetic.",
    occasions: "Daily Signature, Campus, Casual Evenings",
    seasons: "All-Season · Spring through Autumn",
  },
  {
    id: "ice",
    name: "Rasasi Hawas Ice",
    subtitle: "Crisper Chilled Citrus Evolution",
    concentration: "Eau de Parfum",
    family: "Aromatic Citrus Aquatic",
    accentHex: "#38BDF8",
    badgeText: "High Heat",
    handle: "rasasi-hawas-ice-eau-de-parfum-for-men",
    bottleImage:
      "https://cdn.shopify.com/s/files/1/0572/8183/9279/files/Screenshot_2026-07-30_at_12.03.58_PM.png?v=1786477854",
    topNotes: ["Frozen Apple", "Italian Bergamot", "Italian Lemon", "Star Anise"],
    middleNotes: ["Plum", "Orange Blossom", "Cardamom"],
    baseNotes: ["Amber", "Driftwood", "Musk", "Oakmoss"],
    character:
      "Sharpens the Hawas DNA with frosted lemon zest, icy aniseed brightness, and cleaner musk-driftwood projection made for warm Indian afternoons.",
    occasions: "Office, Summer Daytime, Coastal Humidity",
    seasons: "Peak Summer & Monsoon",
  },
  {
    id: "black",
    name: "Rasasi Hawas Black",
    subtitle: "Smoky Fruity-Chypre Authority",
    concentration: "Eau de Parfum",
    family: "Woody Chypre",
    accentHex: "#52525B",
    badgeText: "Formal Wood",
    handle: "rasasi-hawas-black-eau-de-parfum-for-men-2024-new-release",
    bottleImage:
      "https://cdn.shopify.com/s/files/1/0069/4471/8937/files/hawas_black_1.jpg?v=1765539332",
    topNotes: ["Pineapple", "Grapefruit", "Bergamot"],
    middleNotes: ["Patchouli", "Cedarwood", "Jasmine"],
    baseNotes: ["Oakmoss", "Woody Notes", "Amber"],
    character:
      "Trades aquatic sweetness for bold citrus-pineapple depth anchored by earthy patchouli, dry cedarwood, and dark commanding oakmoss.",
    occasions: "Boardrooms, Receptions, Formal Attire",
    seasons: "Monsoon, Autumn & Winter Evenings",
  },
  {
    id: "fire",
    name: "Rasasi Hawas Fire",
    subtitle: "Herbaceous Clary Sage & Mineral Amber",
    concentration: "Eau de Parfum",
    family: "Aromatic Marine Amber",
    accentHex: "#EF4444",
    badgeText: "Evening",
    handle: "rasasi-hawas-fire-eau-de-parfum-100ml-for-man",
    bottleImage:
      "https://cdn.shopify.com/s/files/1/0268/8267/0792/files/HAWAS_FIRE_2_1800x1800_6f0f0e11-66a6-4e20-ae79-012f616b64b0.webp?v=1738261896",
    topNotes: ["French Clary Sage"],
    middleNotes: ["Marine Notes", "Egyptian Jasmine"],
    baseNotes: ["Ambergris", "Mineral Notes", "Amber"],
    character:
      "Moves into textured French clary sage blended with airy Egyptian jasmine and salty mineral ambergris warmth for after-hours character.",
    occasions: "Date Nights, Dinners, Weekend Lounges",
    seasons: "All-Season Evenings & AC Indoors",
  },
  {
    id: "elixir",
    name: "Rasasi Hawas Elixir",
    subtitle: "Spiced Spearmint, Dark Chocolate & Tonka",
    concentration: "Eau de Parfum",
    family: "Oriental Vanilla",
    accentHex: "#F59E0B",
    badgeText: "Cold Night",
    handle: "rasasi-hawas-elixir-eau-de-parfum-100ml-for-men-women-new-release-2025",
    bottleImage:
      "https://cdn.shopify.com/s/files/1/0268/8267/0792/files/1_4f0de855-5fcf-4dc2-b6f4-11295d8db412.png?v=1763365321",
    topNotes: ["Bergamot", "Spearmint", "Artemisia (Mugwort)"],
    middleNotes: ["Dark Chocolate", "Lavender", "Benzoin"],
    baseNotes: ["Vanilla", "Tonka Bean", "White Musk"],
    character:
      "Pairs brisk aromatic mint and lavender against bitter-sweet dark chocolate, resinous benzoin, and creamy tonka-vanilla richness.",
    occasions: "Weddings, Festive Celebrations, Winter Nights",
    seasons: "Winter, Cool Nights & Celebrations",
  },
];

const DISCOVERY_FAQS: DiscoveryFaqItem[] = [
  {
    q: "What is the Rasasi Hawas Discovery Set?",
    a: "The Rasasi Hawas Series Discovery Set is a five-fragrance sample collection curated by Octopus Perfumes in India. It lets buyers test five distinct Hawas Eau de Parfum scents in portable glass spray vials before purchasing a 100ml full bottle.",
  },
  {
    q: "Which fragrances are included in this Rasasi Hawas Discovery Set?",
    a: "Each set contains five individual atomizers: Rasasi Hawas For Him EDP, Rasasi Hawas Ice EDP, Rasasi Hawas Black EDP, Rasasi Hawas Fire EDP, and Rasasi Hawas Elixir EDP.",
  },
  {
    q: "How many bottles or spray vials are included?",
    a: "You receive five separately labelled glass spray atomizers inside every order—one for each of the five Rasasi Hawas variants listed above.",
  },
  {
    q: "What is the size of each bottle?",
    a: "The standard Discovery Set includes 5 × 5ml (25ml total) spray vials delivering roughly 60–75 sprays per fragrance. You can also upgrade to the 5 × 10ml Collector format (50ml total) on this page.",
  },
  {
    q: "Has Rasasi officially manufactured this 5 × 5ml box, or is it retailer-curated?",
    a: "Rasasi Perfumes Industry L.L.C. (Dubai, U.A.E.) manufactures the individual 100ml full bottles and select 100ml+deodorant/shower sets, not a factory 5 × 5ml multi-flanker box. Octopus Perfumes assembles this discovery set in India by decanting straight from genuine sealed 100ml Rasasi retail bottles.",
  },
  {
    q: "Is the Rasasi Hawas Discovery Set worth buying?",
    a: "Yes. Five full 100ml bottles in India exceed ₹15,000 combined, whereas a ₹1,299 5 × 5ml set gives enough juice for several weeks of real skin testing across office, humid outdoors, and evening wear without blind-buy risk.",
  },
  {
    q: "What is the difference between the five Hawas variants?",
    a: "Hawas For Him is fruity-cinnamon aquatic; Hawas Ice cools the profile with frozen lemon and star anise; Hawas Black shifts into pineapple, patchouli, and dark oakmoss woods; Hawas Fire blends clary sage with mineral ambergris; and Hawas Elixir delivers spearmint, lavender, dark chocolate, and vanilla.",
  },
  {
    q: "Which Hawas fragrance is best for everyday use in India?",
    a: "Hawas Ice is favored for intense Indian summer afternoons and daily office wear due to its chilled citrus opening, while classic Hawas For Him remains the most versatile all-season all-rounder.",
  },
  {
    q: "Is Rasasi Hawas suitable for summer?",
    a: "Hawas Ice and Hawas For Him perform strongly in Indian spring and summer heat. Hawas Black adapts cleanly year-round for indoor/formal wear, while Hawas Fire and Hawas Elixir shine brightest in evenings and cooler weather.",
  },
  {
    q: "Can the discovery set be gifted?",
    a: "Yes. Five recognizable Dubai Eau de Parfums in one curated sampling set make an approachable gift for birthdays, travel kits, or groomsmen hampers when you do not want to gamble on one scent profile.",
  },
  {
    q: "Where can I buy the Rasasi Hawas Discovery Set in India?",
    a: "You can order directly on https://buyoctopusperfume.in/rasasi-hawas-discovery-set with Razorpay UPI/card checkout and free pan-India express shipping (1–2 business days handling plus 2–5 business days transit).",
  },
  {
    q: "Are the fragrances Eau de Parfum?",
    a: "Yes. All five included Rasasi Hawas variants—For Him, Ice, Black, Fire, and Elixir—are manufactured by Rasasi Perfumes Industry L.L.C. in Eau de Parfum (EDP) concentration.",
  },
];

export default function RasasiHawasDiscoveryPage() {
  const product = getProductByHandle("rasasi-hawas-discovery-set");
  if (!product) {
    notFound();
  }

  const summary = toGridSummary(toProductSummary(product));

  const relatedHandles = new Set(HAWAS_FLANKERS.map((f) => f.handle));
  relatedHandles.add("rasasi-hawas-tropical-eau-de-parfum-100ml-for-man");

  const allPerfumes = getAllPerfumeSummaries();
  const rasasiFlankerMatches = allPerfumes.filter(
    (p) => relatedHandles.has(p.handle) && p.available
  );
  const otherRasasi = allPerfumes.filter(
    (p) =>
      p.brandSlug === "rasasi" &&
      p.handle !== product.handle &&
      !relatedHandles.has(p.handle) &&
      p.available
  );

  const relatedProducts = [...rasasiFlankerMatches, ...otherRasasi]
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
        name: "Rasasi",
        item: `${CANONICAL_ORIGIN}/brands/rasasi`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Discovery Sets",
        item: `${CANONICAL_ORIGIN}/collections/discovery-sets`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: "Rasasi Hawas Series Discovery Set",
        item: PAGE_URL,
      },
    ],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: DISCOVERY_FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const curatedItemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Fragrances Inside Rasasi Hawas Series Discovery Set",
    numberOfItems: HAWAS_FLANKERS.length,
    itemListElement: HAWAS_FLANKERS.map((f, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${f.name} (${f.concentration})`,
      url: `${CANONICAL_ORIGIN}/products/${f.handle}`,
      image: toAbsoluteAssetUrl(f.bottleImage),
    })),
  };

  const offerMetadataSchema = {
    "@context": "https://schema.org",
    "@type": "Offer",
    url: PAGE_URL,
    priceCurrency: "INR",
    price: Number(product.variants[0]?.price || product.price).toFixed(2),
    availability: "https://schema.org/InStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: {
      "@type": "Organization",
      name: "Octopus Perfumes",
      url: CANONICAL_ORIGIN,
    },
    shippingDetails: STANDARD_SHIPPING_DETAILS,
    hasMerchantReturnPolicy: STANDARD_RETURN_POLICY,
  };

  const schemas = [
    productSchema,
    breadcrumbSchema,
    faqSchema,
    curatedItemListSchema,
    offerMetadataSchema,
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

      <RasasiHawasDiscoveryClient
        product={product}
        summary={summary}
        flankers={HAWAS_FLANKERS}
        faqs={DISCOVERY_FAQS}
        relatedProducts={relatedProducts}
      />
    </>
  );
}
