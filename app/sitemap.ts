import { MetadataRoute } from "next";
import { EDITORIAL_ARTICLES } from "@/lib/editorial";
import { getCanonicalProductPath } from "@/lib/seo";
import {
  SITE_URL,
  getHarshBeniwalPerfumeHandles,
  getValidCollectionSlugs,
  getVerifiedBrandEntries,
  getVerifiedCatalogProducts,
  toSafeDate,
} from "@/lib/sitemap-helpers";

export const dynamic = "force-static";
export const revalidate = false;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entryMap = new Map<string, MetadataRoute.Sitemap[number]>();

  const upsert = (entry: MetadataRoute.Sitemap[number]) => {
    if (!entryMap.has(entry.url)) {
      entryMap.set(entry.url, entry);
    }
  };

  // 1. Homepage (high priority + new architectural hero visuals)
  upsert({
    url: SITE_URL,
    lastModified: now,
    changeFrequency: "daily",
    priority: 1.0,
    images: [
      `${SITE_URL}/images/fragrance-hero-bg.png`,
      `${SITE_URL}/harsh-beniwal/octopus/perfumes/images/overlord_hero.png`,
    ],
  });

  // 2. Core flagship hubs & seasonal / landing pages
  const corePages: Array<{
    path: string;
    priority: number;
    changeFrequency: "daily" | "weekly";
  }> = [
    { path: "/harsh-beniwal/octopus/perfumes", priority: 1.0, changeFrequency: "daily" },
    { path: "/rasasi-hawas-discovery-set", priority: 0.95, changeFrequency: "daily" },
    { path: "/french-avenue-eau-de-brun", priority: 0.95, changeFrequency: "daily" },
    { path: "/octopus-perfume-coupon-code", priority: 0.95, changeFrequency: "daily" },
    { path: "/bulk-orders", priority: 0.9, changeFrequency: "weekly" },
    { path: "/brands", priority: 0.9, changeFrequency: "daily" },
    { path: "/journal", priority: 0.85, changeFrequency: "weekly" },
    { path: "/diwali-gifts", priority: 0.75, changeFrequency: "weekly" },
    { path: "/diwali-gift-ideas", priority: 0.75, changeFrequency: "weekly" },
    { path: "/rakhi-gift-ideas", priority: 0.75, changeFrequency: "weekly" },
    { path: "/pages/about-us", priority: 0.6, changeFrequency: "weekly" },
    { path: "/pages/contact", priority: 0.6, changeFrequency: "weekly" },
    { path: "/pages/privacy-policy", priority: 0.5, changeFrequency: "weekly" },
    { path: "/pages/returns-refund-policy", priority: 0.6, changeFrequency: "weekly" },
    { path: "/pages/shipping-policy", priority: 0.6, changeFrequency: "weekly" },
    { path: "/pages/terms-conditions", priority: 0.5, changeFrequency: "weekly" },
  ];

  for (const page of corePages) {
    upsert({
      url: `${SITE_URL}${page.path}`,
      lastModified: now,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    });
  }

  // 3. Dedicated Octopus Perfume product landing pages
  for (const handle of getHarshBeniwalPerfumeHandles()) {
    upsert({
      url: `${SITE_URL}/harsh-beniwal/octopus/perfumes/${handle}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    });
  }

  // 4. All verified collection pages
  const highPriorityCollections = new Set([
    "all",
    "designer-perfumes",
    "middle-eastern-perfumes",
    "niche-perfumes",
    "bestsellers",
    "new-arrivals",
    "gift-sets",
    "discovery-sets",
    "under-2000",
    "under-5000",
    "men-under-2000",
    "men-under-5000",
    "rasasi-hawas-collection",
    "harsh-beniwal",
    "octopus-perfumes",
  ]);

  for (const slug of getValidCollectionSlugs()) {
    upsert({
      url: `${SITE_URL}/collections/${slug}`,
      lastModified: now,
      changeFrequency: highPriorityCollections.has(slug) ? "daily" : "weekly",
      priority: highPriorityCollections.has(slug) ? 0.9 : 0.8,
    });
  }

  // 5. All verified perfume brand pages (/brands/[slug])
  for (const brand of getVerifiedBrandEntries()) {
    upsert({
      url: `${SITE_URL}/brands/${brand.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    });
  }

  // 6. Editorial guides
  for (const article of EDITORIAL_ARTICLES) {
    upsert({
      url: `${SITE_URL}/journal/${article.slug}`,
      lastModified: toSafeDate(article.publishedAt),
      changeFrequency: "monthly",
      priority: 0.75,
    });
  }

  // 7. Deduplicated canonical eligible perfume pages (excludes non-perfumes and maps HB products to canonical URL)
  for (const product of getVerifiedCatalogProducts(false)) {
    upsert({
      url: `${SITE_URL}${getCanonicalProductPath(product.handle)}`,
      lastModified: toSafeDate(product.createdAt),
      changeFrequency: product.isFlagship ? "daily" : "weekly",
      priority: product.isFlagship ? 0.95 : 0.85,
    });
  }

  return Array.from(entryMap.values());
}
