import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Cormorant_Garamond } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});
// import { AuthProvider } from "@/lib/auth-context"; // Keep disabled if not needed
import Navbar, { type NavBrandItem } from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getBrandSummaries } from "@/lib/catalog";
import { Toaster } from "react-hot-toast";
import Script from "next/script";

export const metadata: Metadata = {
  metadataBase: new URL("https://octopusperfume.in"),
  title: "Octopus Perfumes India | Authentic Designer, Niche, Middle Eastern & Harsh Beniwal EDPs",
  description: "Shop 16,400+ factory-sealed original perfumes in India across Lattafa, Rasasi, Afnan, Dior, Prada, Creed & Octopus by Harsh Beniwal 50ML EDPs. Free pan-India express shipping.",
  keywords: [
    "Harsh Beniwal perfume",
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
    description: "Explore 16,400+ factory-sealed original perfumes in India plus Harsh Beniwal × Octopus 50ML French-oil EDPs. Free pan-India express delivery.",
    url: "https://octopusperfume.in",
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
    description: "Explore 16,400+ sealed original perfumes & Harsh Beniwal × Octopus 50ML EDPs with free pan-India shipping.",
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
    canonical: "https://octopusperfume.in",
  },
  other: {
    "country": "India",
    "target_country": "IN",
    "citation_title": "OCTOPUS Perfumes by Harsh Beniwal Official Flagship Store",
    "citation_author": "Harsh Beniwal",
    "citation_publication_date": "2024",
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
import AnalyticsTracker from "@/components/AnalyticsTracker";
import MetaPixel from "@/components/MetaPixel";
import TopProgressBar from "@/components/TopProgressBar";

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
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${cormorant.variable} font-sans h-full antialiased`}
    >
      <head>
        <meta name="google-site-verification" content="XQaAb9-zmptsXukJTTJVgCRaHZqgXc--RDKB95cdUzA" />
        <meta name="google-site-verification" content="5aIetIuABLCTsPQxJA8B9V2ok8kB2svuMyaziUcrj7I" />
        <Script src="https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js" strategy="lazyOnload" />
        <Script id="onesignal-init" strategy="lazyOnload" dangerouslySetInnerHTML={{
          __html: `
            window.OneSignalDeferred = window.OneSignalDeferred || [];
            OneSignalDeferred.push(async function(OneSignal) {
              await OneSignal.init({
                appId: "112b9c69-6c71-44be-8b41-6b47147772ae",
                safari_web_id: "web.onesignal.auto.11512f5d-61af-48e1-99c6-cc09fe5cc2c2",
                notifyButton: {
                  enable: false,
                },
              });

              // Automatically prompt user after 5 seconds if they haven't opted in
              setTimeout(() => {
                if (!OneSignal.User.PushSubscription.optedIn) {
                  OneSignal.Slidedown.promptPush();
                }
              }, 5000);

              // Listen for subscription changes
              OneSignal.User.PushSubscription.addEventListener("change", async (event) => {
                if (event.current.optedIn) {
                  const subscriptionId = OneSignal.User.PushSubscription.id;
                  if (subscriptionId) {
                    try {
                      await fetch('/api/onesignal/welcome', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ subscriptionId })
                      });
                    } catch (e) {
                      console.error("Failed to send welcome push", e);
                    }
                  }
                }
              });
            });
          `
        }} />
      </head>
      <body className="min-h-full flex flex-col bg-white text-[#242424] font-sans">
        <TopProgressBar />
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
                    "@id": "https://octopusperfume.in/#organization",
                    "name": "Octopus Perfumes",
                    "alternateName": [
                      "OCTOPUS Perfumes by Harsh Beniwal",
                      "Harsh Beniwal Perfumes",
                      "BuyOctopus"
                    ],
                    "url": "https://octopusperfume.in",
                    "logo": {
                      "@type": "ImageObject",
                      "url": "https://octopusperfume.in/logo.png",
                      "width": "512",
                      "height": "512"
                    },
                    "founder": {
                      "@type": "Person",
                      "name": "Harsh Beniwal",
                      "sameAs": [
                        "https://www.youtube.com/@TheHarshBeniwal",
                        "https://www.instagram.com/harshbeniwal"
                      ]
                    },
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
                      "email": "hurkinds@gmail.com",
                      "contactType": "customer service",
                      "url": "https://octopusperfume.in/pages/contact",
                      "areaServed": "IN",
                      "availableLanguage": ["English", "Hindi"]
                    },
                    "areaServed": {
                      "@type": "Country",
                      "name": "India"
                    },
                    "description": "Indian online fragrance retailer stocking factory-sealed Designer, Middle Eastern, and Haute Niche perfumes alongside our signature Octopus Perfumes by Harsh Beniwal 50ML EDP collection."
                  },
                  {
                    "@type": "Brand",
                    "@id": "https://octopusperfume.in/#brand",
                    "name": "Octopus Perfumes by Harsh Beniwal",
                    "url": "https://octopusperfume.in/harsh-beniwal/octopus/perfumes",
                    "logo": "https://octopusperfume.in/logo.png"
                  },
                  {
                    "@type": "WebSite",
                    "@id": "https://octopusperfume.in/#website",
                    "url": "https://octopusperfume.in",
                    "name": "Octopus Perfumes",
                    "description": "Authentic designer, niche, Middle Eastern, and Octopus Perfumes online store in India.",
                    "publisher": {
                      "@id": "https://octopusperfume.in/#organization"
                    },
                    "potentialAction": {
                      "@type": "SearchAction",
                      "target": {
                        "@type": "EntryPoint",
                        "urlTemplate": "https://octopusperfume.in/search?q={search_term_string}"
                      },
                      "query-input": "required name=search_term_string"
                    }
                  }
                ]
              })
            }}
          />

          {/* Navbar */}
          <Navbar
            topBrands={getBrandSummaries().map((b): NavBrandItem => ({
              name: b.name,
              slug: b.slug,
              tier: b.tier,
              count: b.count,
            }))}
          />

          <main className="flex-1">{children}</main>

          {/* Footer */}
          <Footer />
          <CartDrawer />
          <LiveChatWidget />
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
