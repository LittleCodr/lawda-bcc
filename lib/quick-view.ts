import { flushSync } from "react-dom";
import { create } from "zustand";
import type { ProductSummary } from "./catalog-types";
import { prefersReducedMotion } from "./cart-motion";

interface QuickViewState {
  product: ProductSummary | null;
}

export const useQuickView = create<QuickViewState>(() => ({ product: null }));

let origin: HTMLElement | null = null;
const NAME = "quick-photo";

/** Morphs the card photo into the dialog photo (and back) where the browser supports view transitions. */
export function openQuickView(product: ProductSummary, photo: HTMLElement | null) {
  origin = photo;
  const show = () => flushSync(() => useQuickView.setState({ product }));
  if (!document.startViewTransition || prefersReducedMotion() || !photo) return show();
  photo.style.viewTransitionName = NAME;
  document.startViewTransition(() => {
    photo.style.viewTransitionName = "";
    show();
  });
}

export function closeQuickView() {
  const photo = origin?.isConnected ? origin : null;
  const hide = () => flushSync(() => useQuickView.setState({ product: null }));
  if (!document.startViewTransition || prefersReducedMotion() || !photo) return hide();
  const transition = document.startViewTransition(() => {
    hide();
    photo.style.viewTransitionName = NAME;
  });
  transition.finished.finally(() => {
    photo.style.viewTransitionName = "";
  });
}
