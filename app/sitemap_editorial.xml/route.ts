import { EDITORIAL_ARTICLES } from "@/lib/editorial";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { toSafeDate } from "@/lib/sitemap-helpers";

export const dynamic = "force-static";
export const revalidate = false;

export async function GET() {
  const DOMAIN = CANONICAL_ORIGIN;

  const urls = [
    `  <url>
    <loc>${DOMAIN}/journal</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`,
    `  <url>
    <loc>${DOMAIN}/perfume-prices-india</loc>
    <lastmod>${new Date().toISOString().split("T")[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`,
    ...EDITORIAL_ARTICLES.map(
      (a) => `  <url>
    <loc>${DOMAIN}/journal/${a.slug}</loc>
    <lastmod>${toSafeDate(a.publishedAt).toISOString().split("T")[0]}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.75</priority>
  </url>`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
    },
  });
}

