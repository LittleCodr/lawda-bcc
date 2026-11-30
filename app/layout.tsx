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
  metadataBase: new URL("https://www.octopusperfume.in"),
  title: "OCTOPUS Perfumes by Harsh Beniwal | Luxury 50ML EDP Fragrances India",
  description: "Experience official OCTOPUS Perfumes by Harsh Beniwal. 100% original 50ML Eau De Parfum crafted with 25%+ French fragrance oil concentration, beast-mode projection, and 12+ hour longevity. Free express shipping across India.",
  keywords: [
    "Harsh Beniwal perfume",
    "Octopus perfume",
    "Octopus perfume by Harsh Beniwal",
    "Buy Octopus perfume",
    "Octopus perfume official website",
    "Octopus perfumes price",
    "Octopus perfume review",
    "Harsh Beniwal perfume price",
    "Octopus perfume India",
    "BuyOctopus",
    "harsh beniwal octopus perfume",
    "harsh beniwal fragrance",
    "harsh beniwal cologne",
    "overlord perfume harsh beniwal",
    "promised perfume octopus",
    "somersault perfume harsh beniwal",
    "mirage perfume octopus",
    "rhapsody perfume harsh beniwal",
    "outlaw perfume octopus",
    "your move perfume harsh beniwal",
    "paradox perfume octopus",
    "darling perfume harsh beniwal",
    "best edp perfumes for men in india",
    "luxury perfumes india",
    "long lasting perfumes 12 hours",
    "french edp perfumes online",
    "diwali perfume gifts",
    "diwali gifts 2026",
    "luxury diwali gifts india",
    "diwali gift hampers 2026",
    "diwali corporate gifting perfumes",
    "best diwali gift for boyfriend",
    "best diwali gift for girlfriend",
    "diwali gift for husband",
    "diwali gifts for men",
    "diwali perfume gift box",
    "diwali discount luxury perfumes",
    "octopusperfume coupon code OCTOPUS5"
  ],
  authors: [{ name: "Harsh Beniwal - OCTOPUS Perfumes" }],
  creator: "OCTOPUS Perfumes by Harsh Beniwal",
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
    title: "OCTOPUS Perfumes by Harsh Beniwal | Luxury 50ML EDP Fragrances India",
    description: "Shop 100% original OCTOPUS Perfumes by Harsh Beniwal. 9 signature 50ML Eau De Parfums with 25%+ French oils & 12+ hour sillage. Free express delivery in India.",
    url: "https://www.octopusperfume.in",
    siteName: "OCTOPUS Perfumes by Harsh Beniwal",
    images: [
      {
        url: "/harsh-beniwal/octopus/perfumes/images/overlord_box.png",
        width: 1200,
        height: 630,
        alt: "OCTOPUS Perfumes by Harsh Beniwal - Luxury EDP Fragrances",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "OCTOPUS Perfumes by Harsh Beniwal | Luxury 50ML EDP Fragrances India",
    description: "Shop 100% original OCTOPUS Perfumes by Harsh Beniwal with 25%+ French oils & 12+ hour longevity. Free express delivery in India.",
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
    canonical: "https://www.octopusperfume.in",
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
                  enable: true,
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
                    "@type": "Organization",
                    "@id": "https://www.octopusperfume.in/#organization",
                    "name": "OCTOPUS Perfumes by Harsh Beniwal",
                    "alternateName": [
                      "Octopus Perfumes",
                      "Harsh Beniwal Perfumes",
                      "OCTOPUS EDP",
                      "BuyOctopus",
                      "Buy Octopus Perfume",
                      "Octopus Perfume Official Website",
                      "Octopus Perfume India",
                      "Harsh Beniwal fragrance",
                      "Octopus Everlasting Gifts"
                    ],
                    "url": "https://www.octopusperfume.in",
                    "logo": {
                      "@type": "ImageObject",
                      "url": "https://www.octopusperfume.in/logo.png",
                      "width": "512",
                      "height": "512"
                    },
                    "founder": {
                      "@type": "Person",
                      "name": "Harsh Beniwal",
                      "jobTitle": "Actor & Digital Creator",
                      "sameAs": [
                        "https://www.youtube.com/@TheHarshBeniwal",
                        "https://www.instagram.com/harshbeniwal",
                        "https://en.wikipedia.org/wiki/Harsh_Beniwal"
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
                      "telephone": "+91-9876543210",
                      "email": "hurkinds@gmail.com",
                      "contactType": "customer service",
                      "areaServed": "IN",
                      "availableLanguage": ["English", "Hindi"]
                    },
                    "areaServed": {
                      "@type": "Country",
                      "name": "India"
                    },
                    "description": "Official OCTOPUS Perfumes flagship store founded by Harsh Beniwal. Authentic 50ML Eau De Parfums with 25%+ imported French fragrance oils, 12+ hour sillage, free 7ML Paradox tester, and express pan-India delivery."
                  },
                  {
                    "@type": "Brand",
                    "@id": "https://www.octopusperfume.in/#brand",
                    "name": "OCTOPUS Perfumes by Harsh Beniwal",
                    "slogan": "100% Original Beast-Mode 50ML EDP Fragrances",
                    "logo": "https://www.octopusperfume.in/logo.png"
                  },
                  {
                    "@type": "WebSite",
                    "@id": "https://www.octopusperfume.in/#website",
                    "url": "https://www.octopusperfume.in",
                    "name": "OCTOPUS Perfumes",
                    "description": "Official online store for Octopus Perfumes by Harsh Beniwal.",
                    "publisher": {
                      "@id": "https://www.octopusperfume.in/#organization"
                    },
                    "potentialAction": {
                      "@type": "SearchAction",
                      "target": {
                        "@type": "EntryPoint",
                        "urlTemplate": "https://www.octopusperfume.in/search?q={search_term_string}"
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
