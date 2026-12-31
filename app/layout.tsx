import type { Metadata } from "next";
import "./globals.css";
// import { AuthProvider } from "@/lib/auth-context"; // Keep disabled if not needed
import Navbar from "@/components/Navbar";
import { THEME_KEY } from "@/lib/ink";
import QuickView from "@/components/QuickView";
import { getNavBrands } from "@/lib/nav-brands";
import Footer from "@/components/Footer";
import { getBrandSummaries } from "@/lib/catalog";
import { Toaster } from "react-hot-toast";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";

import {
  BRAND_NAME,
  COMPANY_CIN,
  COMPANY_GSTIN,
  LEGAL_ENTITY_NAME,
  SITE_EMAILS,
  SITE_ORIGIN,
  SITE_SOCIAL_URLS,
} from "@/lib/site-config";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-plus-jakarta", display: "swap" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: "Octopus Perfumes India | Authentic Designer, Niche, Middle Eastern & Octopus Perfume EDPs",
  description: "Shop 16,400+ factory-sealed original perfumes in India across Lattafa, Rasasi, Afnan, Dior, Prada, Creed & Octopus Perfume 50ML EDPs. Free pan-India express shipping.",
  keywords: [
    "Octopus Perfume perfume",
    "Octopus perfume",
    "buy perfume online India",
    "original perfumes online",
    "Middle Eastern perfumes India",
    "designer perfumes India",
    "niche perfumes India",
    "Octopus Somersault perfume",
    "Octopus Outlaw perfume",
    "Octopus Mirage perfume",
    "Octopus Overlord perfume",
    "octopusperfume coupon code OCTOPUS5"
  ],
  authors: [{ name: "Octopus Perfumes India" }],
  creator: "OCTOPUS Perfumes",
  publisher: "OCTOPUS Perfumes",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "Octopus Perfumes India | Authentic Designer, Niche & Middle Eastern Fragrances",
    description: "Explore 16,400+ factory-sealed original perfumes in India plus Octopus Perfume 50ML French-oil EDPs. Free pan-India express delivery.",
    url: SITE_ORIGIN,
    siteName: "Octopus Perfumes",
    images: [
      {
        url: "/harsh-beniwal/octopus/perfumes/images/overlord_box.png",
        width: 1200,
        height: 630,
        alt: "Octopus Perfumes India — Luxury Fragrances",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Octopus Perfumes India | Authentic Designer, Niche & Middle Eastern Fragrances",
    description: "Explore 16,400+ sealed original perfumes & Octopus Perfume 50ML EDPs with free pan-India shipping.",
    images: ["/harsh-beniwal/octopus/perfumes/images/overlord_box.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: SITE_ORIGIN,
  },
  other: {
    "country": "India",
    "target_country": "IN",
    "rating": "General",
    "distribution": "Global",
  },
  verification: {
    google: [
      "XQaAb9-zmptsXukJTTJVgCRaHZqgXc--RDKB95cdUzA",
      "5aIetIuABLCTsPQxJA8B9V2ok8kB2svuMyaziUcrj7I",
      "maTiFe5ozIb-1qh8nZ1u6Ac4DuTJAOdJsc82OhScfpE"
    ],
  },
};

import CartDrawer from "@/components/CartDrawer";
import LiveChatWidget from "@/components/LiveChatWidget";
import WelcomeOfferPopup from "@/components/WelcomeOfferPopup";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import MetaPixel from "@/components/MetaPixel";
import TopProgressBar from "@/components/TopProgressBar";
import PushPrompt from "@/components/PushPrompt";

import { AuthProvider } from "@/lib/auth-context";
import { Suspense } from "react";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${jakarta.variable} ${bricolage.variable} font-sans h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://cdn.shopify.com" />
        {/* Sets the saved mode before first paint; the attribute differs from the server's, hence suppressHydrationWarning */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`,
          }}
        />
        <meta name="google-site-verification" content="XQaAb9-zmptsXukJTTJVgCRaHZqgXc--RDKB95cdUzA" />
        <meta name="google-site-verification" content="5aIetIuABLCTsPQxJA8B9V2ok8kB2svuMyaziUcrj7I" />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-ink font-sans">
        <TopProgressBar />
        <PushPrompt />
        <AuthProvider>
          <Suspense fallback={null}>
            <AnalyticsTracker />
            <MetaPixel />
          </Suspense>

          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@graph": [
                  {
                    "@type": ["Organization", "OnlineStore"],
                    "@id": `${SITE_ORIGIN}/#organization`,
                    "name": BRAND_NAME,
                    "legalName": LEGAL_ENTITY_NAME,
                    "taxID": COMPANY_GSTIN,
                    "identifier": COMPANY_CIN,
                    "alternateName": [
                      "OCTOPUS Perfume",
                      "Octopus Perfume",
                      "BuyOctopusPerfume",
                      "BuyOctopus"
                    ],
                    "url": SITE_ORIGIN,
                    "logo": {
                      "@type": "ImageObject",
                      "url": `${SITE_ORIGIN}/logo.png`,
                      "width": "512",
                      "height": "512"
                    },
                    ...(SITE_SOCIAL_URLS.length > 0 ? { "sameAs": SITE_SOCIAL_URLS } : {}),
                    "address": {
                      "@type": "PostalAddress",
                      "streetAddress": "Shri Shanta Sharnam",
                      "addressLocality": "Tonk",
                      "addressRegion": "Rajasthan",
                      "postalCode": "304022",
                      "addressCountry": "IN"
                    },
                    "contactPoint": {
                      "@type": "ContactPoint",
                      "email": SITE_EMAILS.support,
                      "contactType": "customer service",
                      "url": `${SITE_ORIGIN}/pages/contact`,
                      "areaServed": "IN",
                      "availableLanguage": ["English", "Hindi"]
                    },
                    "areaServed": {
                      "@type": "Country",
                      "name": "India"
                    },
                    "description": "Indian online fragrance retailer (CIN U47722HR2025PTC133011, GSTIN 06AAECO7617A1ZR) stocking factory-sealed Designer, Middle Eastern, and Haute Niche perfumes alongside our signature Octopus Perfume 50ML EDP collection."
                  },
                  {
                    "@type": "Brand",
                    "@id": `${SITE_ORIGIN}/#brand`,
                    "name": "Octopus Perfume",
                    "url": `${SITE_ORIGIN}/harsh-beniwal/octopus/perfumes`,
                    "logo": `${SITE_ORIGIN}/logo.png`
                  },
                  {
                    "@type": "WebSite",
                    "@id": `${SITE_ORIGIN}/#website`,
                    "url": SITE_ORIGIN,
                    "name": BRAND_NAME,
                    "description": "Authentic designer, niche, Middle Eastern, and Octopus Perfumes online store in India.",
                    "publisher": {
                      "@id": `${SITE_ORIGIN}/#organization`
                    },
                    "potentialAction": {
                      "@type": "SearchAction",
                      "target": {
                        "@type": "EntryPoint",
                        "urlTemplate": `${SITE_ORIGIN}/search?q={search_term_string}`
                      },
                      "query-input": "required name=search_term_string"
                    }
                  }
                ]
              })
            }}
          />

          {/* Navbar */}
          <Navbar topBrands={getNavBrands(getBrandSummaries())} brandCount={getBrandSummaries().length} />

          <main className="flex-1">{children}</main>

          {/* Footer */}
          <Footer />
          <CartDrawer />
          <QuickView />
          <LiveChatWidget />
          <WelcomeOfferPopup />
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: '#333',
                color: '#fff',
                borderRadius: '8px',
                padding: '12px 16px',
                fontSize: '14px',
                fontWeight: '500',
              },
              success: {
                iconTheme: {
                  primary: '#4ade80',
                  secondary: '#fff',
                },
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
