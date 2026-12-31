import { prefersReducedMotion } from "@/lib/cart-motion";

const ARMS = 200;
const DROPS = 9;
const FRAMES = 16;

/**
 * Clip shapes for a spill that starts at (x, y) and ends covering a w x h box. Fingers run ahead
 * and droplets are thrown past the edge; every frame has the same points, so the browser morphs them.
 */
export function inkFrames(x: number, y: number, w: number, h: number): string[] {
  const reach = Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y));
  const [a, b, c] = [0, 0, 0].map(() => Math.random() * Math.PI * 2);
  const finger = (t: number) => 0.5 * Math.sin(3 * t + a) + 0.32 * Math.sin(5 * t + b) + 0.24 * Math.sin(11 * t + c) * Math.sin(2 * t + a);
  const drops = Array.from({ length: DROPS }, (_, i) => ({
    arm: Math.floor(((i + Math.random() * 0.7) / DROPS) * ARMS),
    ahead: 1.12 + Math.random() * 0.22,
    size: 0.008 + Math.random() ** 2 * 0.034,
  }));

  return Array.from({ length: FRAMES }, (_, f) => {
    const t = f / (FRAMES - 1);
    const grow = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    const base = reach * 1.32 * grow;
    const wild = 0.38 * (1 - t) + 0.1;
    const points: string[] = [];
    const put = (px: number, py: number) => points.push(`${px.toFixed(1)}px ${py.toFixed(1)}px`);
    for (let i = 0; i < ARMS; i++) {
      const angle = (i / ARMS) * Math.PI * 2;
      const r = base * (1 + wild * finger(angle));
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      put(px, py);
      for (const d of drops.filter((d) => d.arm === i)) {
        // A droplet hangs on a zero-width thread, so the whole splash stays one polygon
        const cx = x + Math.cos(angle) * r * d.ahead;
        const cy = y + Math.sin(angle) * r * d.ahead;
        const size = reach * d.size * Math.min(1, grow * 5);
        for (let k = 0; k <= 22; k++) {
          const u = angle + Math.PI + (k / 22) * Math.PI * 2;
          put(cx + Math.cos(u) * size, cy + Math.sin(u) * size);
        }
        put(px, py);
      }
    }
    return `polygon(${points.join(",")})`;
  });
}

const SPILL: KeyframeAnimationOptions = { duration: 1050, easing: "linear", fill: "both" };

export type Theme = "light" | "dark";
export const THEME_KEY = "octopus_theme";
const THEME_EVENT = "octopus:theme";

export const readTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

export function subscribeTheme(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange);
  return () => window.removeEventListener(THEME_EVENT, onChange);
}

function applyTheme(theme: Theme) {
  if (theme === "dark") document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private mode: the choice lasts for this page only
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

/** Switches the whole page, with the new mode spreading like ink from the point that was pressed. */
export function pourTheme(theme: Theme, x: number, y: number) {
  if (!document.startViewTransition || prefersReducedMotion()) return applyTheme(theme);
  const root = document.documentElement;
  root.dataset.pouring = "";
  const transition = document.startViewTransition(() => applyTheme(theme));
  transition.ready
    .then(() => root.animate({ clipPath: inkFrames(x, y, innerWidth, innerHeight) }, { ...SPILL, pseudoElement: "::view-transition-new(root)" }))
    .catch(() => {});
  transition.finished.finally(() => delete root.dataset.pouring);
}

/** The page's own background as 0..1 channels, so a WebGL scene can end on exactly that colour. */
export function pageColour() {
  const dot = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!dot) return [1, 1, 1];
  dot.fillStyle = getComputedStyle(document.body).backgroundColor;
  dot.fillRect(0, 0, 1, 1);
  return [...dot.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => v / 255);
}
