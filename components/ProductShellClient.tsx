"use client";

import { useEffect, useState } from "react";
import type { EnrichedProduct, ProductSummary } from "@/lib/catalog-types";
import { SHELL_DATA_ID, SHELL_TOKENS } from "@/lib/product-shell";
import ProductUI from "@/app/products/[slug]/ProductUI";

interface ShellBundle {
  product: EnrichedProduct;
  summary: ProductSummary;
  similarProducts: ProductSummary[];
  sameBrandProducts: ProductSummary[];
}

/**
 * First paint is the product HTML stamped in at build time, readable without JavaScript.
 * React leaves innerHTML untouched while hydrating; the interactive UI then takes over
 * using the data embedded in the same page.
 */
export default function ProductShellClient() {
  const [bundle, setBundle] = useState<ShellBundle | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const raw = document.getElementById(SHELL_DATA_ID)?.textContent;
        if (raw) setBundle(JSON.parse(raw) as ShellBundle);
      } catch {
        // Keep the static product content on screen
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  if (bundle) return <ProductUI {...bundle} />;

  return <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SHELL_TOKENS.body }} />;
}
