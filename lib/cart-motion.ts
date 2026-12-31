export function prefersReducedMotion(): boolean {
  return typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Sends a copy of the product photo to the bag button. Resolves when it lands. */
export async function flyToCart(source: HTMLElement | null | undefined): Promise<void> {
  const target = document.querySelector<HTMLElement>("[data-cart-target]");
  const img = source instanceof HTMLImageElement ? source : source?.querySelector("img");
  if (!target || !img || prefersReducedMotion()) return;

  const from = img.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (from.width === 0 || to.width === 0) return;

  const size = Math.min(from.width, from.height, 220);
  const ghost = document.createElement("img");
  ghost.src = img.currentSrc || img.src;
  ghost.alt = "";
  ghost.setAttribute("aria-hidden", "true");
  ghost.className = "fly-ghost";
  const left = from.left + (from.width - size) / 2;
  const top = from.top + (from.height - size) / 2;
  Object.assign(ghost.style, { left: `${left}px`, top: `${top}px`, width: `${size}px`, height: `${size}px` });
  // Inside an open <dialog> the ghost has to share its top layer to stay visible
  (img.closest("dialog[open]") || document.body).append(ghost);

  const dx = to.left + to.width / 2 - (left + size / 2);
  const dy = to.top + to.height / 2 - (top + size / 2);
  try {
    await ghost.animate(
      [
        { transform: "translate(0, 0) scale(1)", opacity: 1, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" },
        {
          transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90}px) scale(0.6) rotate(-8deg)`,
          opacity: 1,
          offset: 0.5,
          easing: "cubic-bezier(0.5, 0, 0.8, 0.5)",
        },
        { transform: `translate(${dx}px, ${dy}px) scale(0.1) rotate(10deg)`, opacity: 0.7 },
      ],
      { duration: 640 }
    ).finished;
  } catch {
    // Cancelled when the tab is hidden or the page changes
  }
  ghost.remove();
  target.classList.remove("cart-land");
  void target.offsetWidth;
  target.classList.add("cart-land");
}
