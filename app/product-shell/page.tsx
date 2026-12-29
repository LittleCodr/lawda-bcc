import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductShellClient from "@/components/ProductShellClient";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { SHELL_TOKENS } from "@/lib/product-shell";

// Build-time template only: scripts/generate-product-pages.mjs stamps one page per product from
// this route's exported HTML, then deletes the template from out/.
export const dynamic = "force-static";

const url = `${CANONICAL_ORIGIN}/${SHELL_TOKENS.path}`;
const image = `${CANONICAL_ORIGIN}/${SHELL_TOKENS.image}`;

export const metadata: Metadata = {
  title: SHELL_TOKENS.title,
  description: SHELL_TOKENS.description,
  keywords: null,
  alternates: { canonical: url },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  openGraph: {
    title: SHELL_TOKENS.title,
    description: SHELL_TOKENS.description,
    url,
    siteName: "Octopus Perfumes",
    images: [{ url: image, alt: SHELL_TOKENS.imageAlt }],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SHELL_TOKENS.title,
    description: SHELL_TOKENS.description,
    images: [image],
  },
};

export default function ProductShellPage() {
  if (process.env.STATIC_EXPORT !== "1") notFound();
  return <ProductShellClient />;
}
