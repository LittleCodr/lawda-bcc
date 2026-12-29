/** Fails the deploy if any sitemap URL in out/ would be hard to index. Run after generate-product-pages. */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";

const OUT = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "out");
const ORIGIN = "https://buyoctopusperfume.in";
const locs = (file) =>
  [...fs.readFileSync(path.join(OUT, file), "utf8").matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const sitemaps = fs.readdirSync(OUT).filter((f) => /^sitemap.*\.xml$/.test(f));
const urls = [...new Set(sitemaps.flatMap(locs))];
const WORKERS = 2;

const problems = new Map();
const flag = (kind, url) => {
  if (!problems.has(kind)) problems.set(kind, []);
  problems.get(kind).push(url);
};
const titles = [];

function checkUrl(url) {
  const rel = url.slice(ORIGIN.length).replace(/^\//, "") || "index";
  const file = path.join(OUT, `${rel}.html`);
  if (!url.startsWith(ORIGIN) || !fs.existsSync(file)) {
    flag("missing page (404)", url);
    return;
  }
  const html = fs.readFileSync(file, "utf8");
  const mainStart = html.indexOf("<main");
  const main = html.slice(mainStart, html.indexOf("</main>", mainStart));
  if (html.includes("OCTSHELL")) flag("unfilled template token", url);
  if (html.includes("noindex")) flag("noindex", url);
  if (!main.includes("<h1")) flag("no visible <h1> in <main> (content hidden from non-JS crawlers)", url);

  const want = url === ORIGIN ? [ORIGIN, `${ORIGIN}/`] : [url];
  const canonicals = [
    ...[...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]),
    // the copy React applies on hydration
    ...[...html.matchAll(/\\"rel\\":\\"canonical\\",\\"href\\":\\"([^"\\]+)\\"/g)].map((m) => m[1]),
  ];
  if (canonicals.length === 0) flag("no canonical", url);
  if (canonicals.some((c) => !want.includes(c))) flag("canonical points elsewhere", url);

  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] || "";
  if (!title) flag("no title", url);
  // Hash rather than keep the title: a matched substring would hold the whole page in memory
  titles.push(createHash("md5").update(title).digest("base64"));

  if (rel.startsWith("products/")) {
    const nodes = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
      try {
        return JSON.parse(m[1]);
      } catch {
        flag("invalid JSON-LD", url);
        return {};
      }
    });
    const product = nodes.filter((n) => n["@type"] === "Product" || n["@type"] === "ProductGroup");
    if (product.length !== 1) flag("needs exactly one Product schema", url);
    else {
      const offers = product[0].offers ? [product[0].offers] : (product[0].hasVariant || []).map((v) => v.offers);
      if (!offers.length || offers.some((o) => !(Number(o?.price) > 0) || !o.availability)) flag("offer without price", url);
    }
  }
}

if (!isMainThread) {
  urls.forEach((url, i) => i % WORKERS === workerData && checkUrl(url));
  parentPort.postMessage({ problems: [...problems], titles });
} else {
  const results = await Promise.all(
    Array.from(
      { length: WORKERS },
      (_, i) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(fileURLToPath(import.meta.url), { workerData: i });
          worker.on("message", resolve);
          worker.on("error", reject);
        })
    )
  );
  for (const r of results) for (const [kind, list] of r.problems) list.forEach((u) => flag(kind, u));
  for (const f of fs.readdirSync(OUT)) if (/orders|shiprocket/i.test(f) && !f.startsWith("bulk-orders")) flag("customer data in public output", f);

  const counts = new Map();
  for (const t of results.flatMap((r) => r.titles)) counts.set(t, (counts.get(t) || 0) + 1);
  const repeated = [...counts.values()].filter((n) => n > 1).reduce((a, n) => a + n, 0);
  console.log(`Checked ${urls.length} sitemap URLs. Pages sharing a title with another page: ${repeated}`);
  for (const [kind, list] of problems) console.error(`❌ ${kind}: ${list.length}, e.g. ${list.slice(0, 3).join(", ")}`);
  if (problems.size > 0) process.exitCode = 1;
  else console.log("✅ Every sitemap URL is a real page with visible content and a self-canonical");
}
