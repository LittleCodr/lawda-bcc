/**
 * Post-build step for the static export. `next build` renders the top STATIC_PRODUCT_BUILD_LIMIT
 * products; this stamps a complete page for every remaining perfume from out/product-shell.html,
 * and writes redirect pages for next.config.ts redirects (static hosting ignores that config).
 *
 * Run: node --import ./scripts/lib/register-app-ts.mjs scripts/generate-product-pages.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getAllProducts, toGridSummary, toProductSummary, formatPriceINR } from "@/lib/catalog";
import { getBrandNeighbours, createSimilarFinder } from "@/lib/related-products";
import {
  CANONICAL_ORIGIN,
  COLLECTION_CONSOLIDATION_REDIRECTS,
  buildProductBreadcrumbJsonLd,
  buildProductFaqItems,
  buildProductJsonLd,
  buildProductSeoMeta,
  getCanonicalBrandPath,
  getCanonicalProductPath,
  isIndexableProduct,
  toAbsoluteAssetUrl,
} from "@/lib/seo";
import { photoSrcSet } from "@/lib/photo-sizes";
import { SHELL_DATA_ID, SHELL_TOKENS } from "@/lib/product-shell";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "out");

const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Value sits in a JSON string that itself sits in a JS string inside <script>
const escFlight = (s) =>
  JSON.stringify(JSON.stringify(String(s ?? "")).slice(1, -1)).slice(1, -1).replace(/</g, "\\u003c");
// Same widths and sizes as the gallery in ProductImageGallery.tsx
const srcSetAttr = (src) => {
  const srcSet = photoSrcSet(src, [540, 900, 1600]);
  return srcSet ? `sizes="(min-width: 1024px) 640px, 92vw" srcset="${esc(srcSet)}" ` : "";
};
const jsonForScript = (v) => JSON.stringify(v).replace(/</g, "\\u003c");

/** Split the template once into literals and { key, flight } slots. */
function compileTemplate(html) {
  const tokenRe = new RegExp(
    `${CANONICAL_ORIGIN}/(${SHELL_TOKENS.path}|${SHELL_TOKENS.image})|(${Object.values(SHELL_TOKENS).join("|")})`,
    "g"
  );
  const keyOf = Object.fromEntries(Object.entries(SHELL_TOKENS).map(([k, v]) => [v, k]));
  const parts = [];
  for (const chunk of html.split(/(<script\b[\s\S]*?<\/script>)/)) {
    const flight = chunk.startsWith("<script");
    let last = 0;
    for (const m of chunk.matchAll(tokenRe)) {
      parts.push(chunk.slice(last, m.index), { key: keyOf[m[1] || m[2]], flight });
      last = m.index + m[0].length;
    }
    parts.push(chunk.slice(last));
  }
  const literals = parts.filter((p) => typeof p === "string").join("");
  if (literals.includes("OCTSHELL")) throw new Error("Unrecognised OCTSHELL token left in the template");
  for (const key of ["title", "description", "path", "body"]) {
    if (!parts.some((p) => p.key === key && !p.flight)) throw new Error(`Template HTML has no ${key} slot`);
  }
  return parts;
}

const productLinks = (heading, items) =>
  items.length === 0
    ? ""
    : `<section class="mt-10"><h2 class="font-serif text-2xl font-semibold text-[#242424] mb-4">${esc(heading)}</h2><ul class="space-y-2 text-sm">${items
        .map(
          (p) =>
            `<li><a class="underline" href="${esc(getCanonicalProductPath(p.handle))}">${esc(p.title)}</a> · ${esc(formatPriceINR(p.price))}</li>`
        )
        .join("")}</ul></section>`;

function renderBody(product, bundle, faqs) {
  const img = product.images[0];
  const specs = [
    ["Brand", product.brand],
    ["Concentration", product.concentration],
    ["Size", product.primarySize !== "Standard" ? product.primarySize : ""],
    ["For", product.gender],
    ["Scent family", product.families.filter((f) => f !== "Signature Blend").join(", ")],
    ["Top notes", product.notes?.top?.join(", ")],
    ["Heart notes", product.notes?.heart?.join(", ")],
    ["Base notes", product.notes?.base?.join(", ")],
    ["Country of origin", product.origin],
    ["Imported by", product.importer],
    ["Manufactured by", product.manufacturer],
  ].filter(([, v]) => v);
  const brandPath = getCanonicalBrandPath(product.brandSlug);
  const variants =
    product.variants.length > 1
      ? `<ul class="mt-3 space-y-1 text-sm">${product.variants
          .map((v) => `<li>${esc(v.title)}: ${esc(formatPriceINR(v.price))}</li>`)
          .join("")}</ul>`
      : "";

  return `<article class="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-12">
<nav aria-label="Breadcrumb" class="text-xs text-[#777777] mb-6 flex flex-wrap items-center gap-2"><a href="/">Home</a><span>/</span><a href="/brands">Brands</a><span>/</span><a href="${esc(brandPath)}">${esc(product.brand)}</a><span>/</span><span>${esc(product.title)}</span></nav>
<div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
<div class="lg:col-span-7">${img ? `<img class="w-full aspect-square object-contain" ${srcSetAttr(img.src)}src="${esc(toAbsoluteAssetUrl(img.src))}" alt="${esc(img.alt || product.title)}" width="800" height="800" fetchpriority="high"/>` : ""}</div>
<div class="lg:col-span-5 space-y-6">
<div><h1 class="font-serif text-[28px] sm:text-[36px] font-semibold text-[#242424] tracking-tight">${esc(product.title)}</h1>
<p class="mt-3"><span class="text-3xl font-bold text-[#242424]">${esc(formatPriceINR(product.price))}</span> <span class="text-xs">${product.available ? "In stock" : "Currently sold out"} · inclusive of all taxes · free delivery in India</span></p>${variants}</div>
<table class="w-full text-sm"><tbody>${specs
    .map(([k, v]) => `<tr><th scope="row" class="text-left pr-4 py-2 font-semibold">${esc(k)}</th><td class="py-2">${esc(v)}</td></tr>`)
    .join("")}</tbody></table>
</div></div>
<section class="mt-10"><h2 class="font-serif text-2xl font-semibold text-[#242424] mb-4">About ${esc(product.title)}</h2><div class="text-sm leading-relaxed">${product.cleanHtml || esc(product.plainDescription)}</div></section>
<section class="mt-10"><h2 class="font-serif text-2xl font-semibold text-[#242424] mb-4">Questions and answers</h2>${faqs
    .map((f) => `<h3 class="font-semibold mt-4">${esc(f.q)}</h3><p class="text-sm">${esc(f.a)}</p>`)
    .join("")}</section>
${productLinks(`More from ${product.brand}`, bundle.sameBrandProducts)}
${productLinks("Similar perfumes", bundle.similarProducts)}
</article><script type="application/json" id="${SHELL_DATA_ID}">${jsonForScript(bundle)}</script>`;
}

function generateProducts() {
  const templatePath = path.join(OUT, "product-shell.html");
  const slots = compileTemplate(fs.readFileSync(templatePath, "utf8"));
  const products = getAllProducts(false);
  const findSimilar = createSimilarFinder(products);
  const dir = path.join(OUT, "products");
  let created = 0;
  let existing = 0;

  for (const product of products) {
    const canonicalPath = getCanonicalProductPath(product.handle);
    if (!isIndexableProduct(product) || !canonicalPath.startsWith("/products/")) continue;
    const target = path.join(dir, `${product.handle}.html`);
    if (fs.existsSync(target)) {
      existing++;
      continue;
    }
    const seo = buildProductSeoMeta(product);
    const bundle = {
      product,
      summary: toGridSummary(toProductSummary(product)),
      similarProducts: findSimilar(product, 8).map((p) => toGridSummary(toProductSummary(p))),
      sameBrandProducts: getBrandNeighbours(products, product, 8).map((p) => toGridSummary(toProductSummary(p))),
    };
    const values = {
      title: seo.title,
      description: seo.description,
      path: `${CANONICAL_ORIGIN}${canonicalPath}`,
      image: toAbsoluteAssetUrl(product.images[0]?.src),
      imageAlt: product.images[0]?.alt || product.title,
      body: renderBody(product, bundle, buildProductFaqItems(product)),
    };
    const jsonLd = [buildProductJsonLd(product), buildProductBreadcrumbJsonLd(product)]
      .map((node) => `<script type="application/ld+json">${jsonForScript(node)}</script>`)
      .join("");
    const html = slots
      .map((s) =>
        typeof s === "string" ? s : s.key === "body" ? values.body : s.flight ? escFlight(values[s.key]) : esc(values[s.key])
      )
      .join("")
      .replace("</head>", () => `${jsonLd}</head>`);
    fs.writeFileSync(target, html, "utf8");
    created++;
  }

  // The template itself must never be served
  for (const name of ["product-shell.html", "product-shell.txt", "product-shell"]) {
    fs.rmSync(path.join(OUT, name), { recursive: true, force: true });
  }
  console.log(`✅ Product pages: ${created} stamped with full content, ${existing} rendered by Next.js`);
}

async function generateRedirects() {
  // next.config.ts omits redirects() while STATIC_EXPORT is set, so load it without the flag
  delete process.env.STATIC_EXPORT;
  const { default: nextConfig } = await import("../next.config.ts");
  const rules = new Map(
    Object.entries(COLLECTION_CONSOLIDATION_REDIRECTS).map(([slug, to]) => [`/collections/${slug}`, to])
  );
  for (const { source, destination, has } of await nextConfig.redirects()) {
    if (has) continue; // host redirects are handled by the CDN
    const m = source.match(/^(.*):(\w+)\(([^)]+)\)$/);
    if (m) for (const v of m[3].split("|")) rules.set(m[1] + v, destination.replace(`:${m[2]}`, v));
    else if (!source.includes(":")) rules.set(source, destination);
  }
  let written = 0;
  for (const [from, first] of rules) {
    let to = first;
    for (let hops = 0; rules.has(to) && hops < 5; hops++) to = rules.get(to);
    const target = path.join(OUT, `${from}.html`);
    if (fs.existsSync(target) || !fs.existsSync(path.join(OUT, `${to}.html`))) continue;
    const url = esc(`${CANONICAL_ORIGIN}${to}`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(
      target,
      `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Redirecting</title><meta http-equiv="refresh" content="0; url=${url}"><link rel="canonical" href="${url}"></head><body><a href="${url}">This page has moved</a></body></html>`
    );
    written++;
  }
  console.log(`✅ Redirect pages: ${written} written`);
}

generateProducts();
await generateRedirects();
