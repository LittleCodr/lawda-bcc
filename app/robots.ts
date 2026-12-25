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
    "/asdbasioudhasuiasdhasuadh3923y29yr389yhsiuahf97832yr93-asdbvu32rguifbeiubf2738tg7g7ags79ag783ty978y9y78tg82387fg3278",
  ];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: "OAI-SearchBot", allow: "/", disallow },
      { userAgent: "ChatGPT-User", allow: "/", disallow },
      { userAgent: "GPTBot", allow: "/", disallow },
      { userAgent: "PerplexityBot", allow: "/", disallow },
      { userAgent: "ClaudeBot", allow: "/", disallow },
      { userAgent: "Google-Extended", allow: "/", disallow },
      { userAgent: "Applebot-Extended", allow: "/", disallow },
    ],
    sitemap: [
      `${CANONICAL_ORIGIN}/sitemap.xml`,
      `${CANONICAL_ORIGIN}/sitemap_perfumes.xml`,
    ],
    host: CANONICAL_ORIGIN,
  };
}
