export interface WelcomePreferenceOption {
  id: string;
  label: string;
  ctaLabel: string;
  href: string;
}

export const WELCOME_DELAY_MS = 25_000;
export const WELCOME_EXIT_INTENT_MIN_ELAPSED_MS = 2_500;
export const WELCOME_DISMISS_DAYS = 14;
export const WELCOME_DISMISS_MS = WELCOME_DISMISS_DAYS * 24 * 60 * 60 * 1000;

export const WELCOME_STORAGE_KEYS = {
  dismissedUntil: "octopus_welcome_dismissed_until",
  subscribed: "octopus_welcome_subscribed",
  hasOrdered: "octopus_has_ordered",
  pendingCoupon: "octopus_pending_coupon",
  visitShown: "octopus_welcome_visit_shown",
  visitElapsedMs: "octopus_welcome_visit_elapsed_ms",
} as const;

export const WELCOME_PREFERENCE_OPTIONS: WelcomePreferenceOption[] = [
  {
    id: "middle-eastern",
    label: "Middle Eastern",
    ctaLabel: "Explore Middle Eastern Scents",
    href: "/collections/middle-eastern-perfumes",
  },
  {
    id: "niche",
    label: "Niche & Luxury",
    ctaLabel: "Shop Niche & Luxury",
    href: "/collections/niche-perfumes",
  },
  {
    id: "men",
    label: "Men's Scents",
    ctaLabel: "Shop Men's Perfumes",
    href: "/collections/men",
  },
  {
    id: "women",
    label: "Women's Scents",
    ctaLabel: "Shop Women's Perfumes",
    href: "/collections/women",
  },
  {
    id: "oud",
    label: "Oud & Amber",
    ctaLabel: "Explore Oud & Amber",
    href: "/collections/amber-oud",
  },
  {
    id: "fresh",
    label: "Fresh & Citrus",
    ctaLabel: "Explore Fresh & Citrus",
    href: "/collections/citrus-fresh",
  },
];

export const DEFAULT_WELCOME_DESTINATION: WelcomePreferenceOption = {
  id: "bestsellers",
  label: "Bestsellers",
  ctaLabel: "Shop Bestsellers",
  href: "/collections/bestsellers",
};

export function getBestFitDestination(preferenceId?: string | null): WelcomePreferenceOption {
  if (!preferenceId) return DEFAULT_WELCOME_DESTINATION;
  const normalized = preferenceId.trim().toLowerCase();
  return (
    WELCOME_PREFERENCE_OPTIONS.find((opt) => opt.id === normalized) ||
    DEFAULT_WELCOME_DESTINATION
  );
}

const EXCLUDED_EXACT_OR_PREFIX_ROUTES = [
  "/cart",
  "/checkout",
  "/account",
  "/auth",
  "/asdbasioudhasu",
  "/pages/privacy-policy",
  "/pages/terms-conditions",
  "/pages/returns-refund-policy",
  "/pages/shipping-policy",
  "/pages/cancellation-policy",
  "/pages/refund-policy",
  "/pages/terms-of-service",
  "/pages/contact",
];

export function isWelcomeExcludedPath(pathname?: string | null): boolean {
  if (!pathname) return false;
  const clean = pathname.split("?")[0].replace(/\/+$/, "") || "/";
  return EXCLUDED_EXACT_OR_PREFIX_ROUTES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`) || (prefix === "/asdbasioudhasu" && clean.startsWith(prefix))
  );
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function isWelcomeSuppressed(params: {
  localStore: StorageLike;
  sessionStore: StorageLike;
  now?: number;
}): { suppressed: boolean; reason: string } {
  const now = params.now ?? Date.now();
  try {
    if (params.sessionStore.getItem(WELCOME_STORAGE_KEYS.visitShown) === "1") {
      return { suppressed: true, reason: "already_shown_this_visit" };
    }
    if (params.localStore.getItem(WELCOME_STORAGE_KEYS.subscribed) === "1") {
      return { suppressed: true, reason: "already_subscribed" };
    }
    if (params.localStore.getItem(WELCOME_STORAGE_KEYS.hasOrdered) === "1") {
      return { suppressed: true, reason: "past_customer" };
    }
    if (params.localStore.getItem(WELCOME_STORAGE_KEYS.pendingCoupon) === "WELCOME10") {
      return { suppressed: true, reason: "coupon_already_saved" };
    }
    const dismissedUntilRaw = params.localStore.getItem(WELCOME_STORAGE_KEYS.dismissedUntil);
    if (dismissedUntilRaw) {
      const dismissedUntil = Number(dismissedUntilRaw);
      if (Number.isFinite(dismissedUntil) && dismissedUntil > now) {
        return { suppressed: true, reason: "recently_dismissed" };
      }
    }
  } catch {
    return { suppressed: false, reason: "storage_unavailable" };
  }
  return { suppressed: false, reason: "eligible" };
}

export function recordWelcomeDismissal(
  localStore: StorageLike,
  sessionStore: StorageLike,
  now = Date.now()
): void {
  try {
    localStore.setItem(
      WELCOME_STORAGE_KEYS.dismissedUntil,
      String(now + WELCOME_DISMISS_MS)
    );
    sessionStore.setItem(WELCOME_STORAGE_KEYS.visitShown, "1");
  } catch {
    // ignore storage errors
  }
}

export function recordWelcomeConversion(
  localStore: StorageLike,
  sessionStore: StorageLike
): void {
  try {
    localStore.setItem(WELCOME_STORAGE_KEYS.pendingCoupon, "WELCOME10");
    localStore.setItem(WELCOME_STORAGE_KEYS.subscribed, "1");
    sessionStore.setItem(WELCOME_STORAGE_KEYS.visitShown, "1");
  } catch {
    // ignore storage errors
  }
}

export function readVisitElapsedMs(sessionStore: StorageLike): number {
  try {
    const val = Number(sessionStore.getItem(WELCOME_STORAGE_KEYS.visitElapsedMs) || 0);
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

export function writeVisitElapsedMs(sessionStore: StorageLike, ms: number): void {
  try {
    sessionStore.setItem(
      WELCOME_STORAGE_KEYS.visitElapsedMs,
      String(Math.max(0, Math.round(ms)))
    );
  } catch {
    // ignore
  }
}
