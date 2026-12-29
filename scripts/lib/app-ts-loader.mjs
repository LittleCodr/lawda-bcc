// Lets plain Node scripts import the app's own TypeScript modules ("@/lib/..." aliases,
// extensionless paths, bare JSON) so build scripts share one implementation with the pages.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export async function resolve(specifier, context, nextResolve) {
  const isAlias = specifier.startsWith("@/");
  if (isAlias || specifier.startsWith("./") || specifier.startsWith("../")) {
    const parentDir = context.parentURL?.startsWith("file:")
      ? path.dirname(fileURLToPath(context.parentURL))
      : process.cwd();
    const base = isAlias ? path.join(ROOT, specifier.slice(2)) : path.resolve(parentDir, specifier);
    for (const candidate of [base, `${base}.ts`, `${base}.tsx`]) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const url = pathToFileURL(candidate).href;
        if (candidate.endsWith(".json")) return { url, format: "app-json", shortCircuit: true };
        return nextResolve(url, context);
      }
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (context.format === "app-json") {
    const json = fs.readFileSync(fileURLToPath(url), "utf8");
    return { format: "module", shortCircuit: true, source: `export default JSON.parse(${JSON.stringify(json)});` };
  }
  return nextLoad(url, context);
}
