const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const productsPath = path.join(rootDir, "lib", "data", "products.json");
const outPath = path.join(rootDir, "worker-api", "src", "data", "price-index.json");

function main() {
  const raw = JSON.parse(fs.readFileSync(productsPath, "utf8"));
  const index = {};

  for (const p of raw) {
    if (!p || p.id == null) continue;
    const pid = String(p.id).trim();
    const variants = Array.isArray(p.variants) ? p.variants : [];
    for (const v of variants) {
      const price = Math.round(Number(v?.price || 0));
      if (price > 0 && v?.id != null) {
        index[`${pid}:${String(v.id).trim()}`] = price;
      }
    }
    const firstPrice = Math.round(Number(variants[0]?.price || p.price || 0));
    if (firstPrice > 0) {
      index[pid] = firstPrice;
    }
  }

  // Flagship legacy IDs & SKUs from lib/products.ts
  const legacyEntries = {
    "darling-women": 849,
    darling: 849,
    sku001: 849,
    mirage: 999,
    sku003: 999,
    outlaw: 1099,
    sku004: 1099,
    promised: 1099,
    sku005: 1099,
    overlord: 1299,
    sku006: 1299,
    paradox: 1399,
    sku007: 1399,
    somersault: 1899,
    sku008: 1899,
    "your-move": 1199,
    sku009: 1199,
    rhapsody: 799,
    sku010: 799,
  };
  for (const [k, v] of Object.entries(legacyEntries)) {
    if (!index[k]) index[k] = v;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(index), "utf8");
  const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`Generated ${outPath} (${Object.keys(index).length} entries, ${sizeKb} KB)`);
}

main();
