import { MetadataRoute } from "next";
import { CANONICAL_ORIGIN } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  // Keep /search, /track, /account, /auth crawlable so search engines can process their noindex directives
  const disallow = ["/api/", "/checkout/", "/payu-proxy/"];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      {
        userAgent: [
          "GPTBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Google-Extended",
          "Applebot-Extended",
          "CCBot",
          "Bytespider",
          "Diffbot",
        ],
        disallow: ["/"],
      },
    ],
    sitemap: [
      `${CANONICAL_ORIGIN}/sitemap.xml`,
      `${CANONICAL_ORIGIN}/sitemap_perfumes.xml`,
      `${CANONICAL_ORIGIN}/sitemap_brands.xml`,
      `${CANONICAL_ORIGIN}/sitemap_collections.xml`,
      `${CANONICAL_ORIGIN}/sitemap_editorial.xml`,
    ],
    host: CANONICAL_ORIGIN,
  };
}
