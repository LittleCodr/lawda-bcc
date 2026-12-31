import { MetadataRoute } from "next";
import { CANONICAL_ORIGIN } from "@/lib/seo";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  // Keep /search, /track, /account, /auth crawlable so search engines can process their noindex directives
  const disallow = [
    "/api/",
    "/checkout/",
    "/payu-proxy/",
    "/razorpay-proxy/",
  ];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      // Bots that fetch pages for AI answers, then the training crawlers
      ...[
        "OAI-SearchBot",
        "ChatGPT-User",
        "Claude-SearchBot",
        "Claude-User",
        "PerplexityBot",
        "Perplexity-User",
        "GPTBot",
        "ClaudeBot",
        "Google-Extended",
        "Applebot-Extended",
      ].map((userAgent) => ({ userAgent, allow: "/", disallow })),
    ],
    sitemap: [
      `${CANONICAL_ORIGIN}/sitemap.xml`,
      `${CANONICAL_ORIGIN}/sitemap_perfumes.xml`,
    ],
    host: CANONICAL_ORIGIN,
  };
}
