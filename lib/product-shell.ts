/**
 * Tokens rendered by app/product-shell and swapped for real values, per product, by
 * scripts/generate-product-pages.mjs after `next build`. They are ordinary route output, so the
 * values land in the HTML *and* in the serialized React payload. If only the HTML were edited,
 * hydration would restore the template's title and canonical.
 */
export const SHELL_TOKENS = {
  title: "OCTSHELLTITLE",
  description: "OCTSHELLDESCRIPTION",
  path: "OCTSHELLPATH",
  image: "OCTSHELLIMAGE",
  imageAlt: "OCTSHELLALT",
  body: "OCTSHELLBODY",
} as const;

export const SHELL_DATA_ID = "product-shell-data";
