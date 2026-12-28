"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Check,
  Copy,
  Gift,
  Loader2,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { apiUrl } from "@/lib/api";
import { trackPopupEvent } from "@/lib/analytics";
import { useAuth } from "@/lib/auth-context";
import { useCartStore } from "@/lib/store";
import {
  getBestFitDestination,
  isWelcomeExcludedPath,
  isWelcomeSuppressed,
  readVisitElapsedMs,
  recordWelcomeConversion,
  recordWelcomeDismissal,
  WELCOME_DELAY_MS,
  WELCOME_EXIT_INTENT_MIN_ELAPSED_MS,
  WELCOME_PREFERENCE_OPTIONS,
  WELCOME_STORAGE_KEYS,
  writeVisitElapsedMs,
  type WelcomePreferenceOption,
} from "@/lib/welcome-offer";

function hasActiveBlockingOverlay(cartOpen: boolean): boolean {
  if (cartOpen || typeof document === "undefined") return true;
  if (document.body.dataset.ayeshaOpen === "1") return true;
  if (document.querySelector("dialog[open]")) return true;
  if (document.querySelector('[role="dialog"][aria-modal="true"]')) return true;
  return false;
}

export default function WelcomeOfferPopup() {
  const pathname = usePathname() || "/";
  const { user, loading: authLoading } = useAuth();
  const cartOpen = useCartStore((s) => s.isOpen);

  const [isOpen, setIsOpen] = useState(false);
  const [serverChecked, setServerChecked] = useState(true);
  const [serverEligible, setServerEligible] = useState(true);

  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [preference, setPreference] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [convertedCode, setConvertedCode] = useState("");
  const [convertedMessage, setConvertedMessage] = useState("");
  const [bestFit, setBestFit] = useState<WelcomePreferenceOption | null>(null);
  const [clipboardCopied, setClipboardCopied] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const isOpenRef = useRef(false);
  const elapsedRef = useRef(0);
  const triggerSourceRef = useRef<"timer" | "exit_intent">("timer");

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  // Verify signed-in customer / subscriber eligibility asynchronously with server
  useEffect(() => {
    if (authLoading || typeof window === "undefined") return;

    const localCheck = isWelcomeSuppressed({
      localStore: window.localStorage,
      sessionStore: window.sessionStorage,
    });
    if (localCheck.suppressed) return;

    const userEmail = user?.email || "";
    const userId = user?.uid || "";
    if (!userEmail && (!userId || user?.isAnonymous)) return;

    let cancelled = false;
    const params = new URLSearchParams();
    if (userEmail) params.set("email", userEmail);
    if (userId) params.set("uid", userId);

    Promise.resolve()
      .then(() => {
        if (!cancelled) setServerChecked(false);
        return fetch(apiUrl(`/api/welcome-offer?${params.toString()}`));
      })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { eligible?: boolean; reason?: string } | null) => {
        if (cancelled) return;
        if (data && data.eligible === false) {
          setServerEligible(false);
          try {
            if (data.reason === "already_subscribed") {
              window.localStorage.setItem(WELCOME_STORAGE_KEYS.subscribed, "1");
            } else if (data.reason === "already_ordered" || data.reason === "already_redeemed") {
              window.localStorage.setItem(WELCOME_STORAGE_KEYS.hasOrdered, "1");
            }
          } catch {
            // ignore storage failure
          }
        }
        setServerChecked(true);
      })
      .catch(() => {
        if (!cancelled) setServerChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  const tryOpenPopup = useCallback(
    (source: "timer" | "exit_intent") => {
      if (typeof window === "undefined") return false;
      if (isOpenRef.current) return false;
      if (isWelcomeExcludedPath(pathname)) return false;
      if (!serverChecked || !serverEligible) return false;
      if (hasActiveBlockingOverlay(cartOpen)) return false;

      const sup = isWelcomeSuppressed({
        localStore: window.localStorage,
        sessionStore: window.sessionStorage,
      });
      if (sup.suppressed) return false;

      try {
        window.sessionStorage.setItem(WELCOME_STORAGE_KEYS.visitShown, "1");
      } catch {
        // ignore storage restrictions
      }

      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      triggerSourceRef.current = source;
      isOpenRef.current = true;
      setIsOpen(true);

      trackPopupEvent("popup_shown", {
        offer_code: "WELCOME10",
        trigger_source: source,
        page_path: pathname,
      });

      return true;
    },
    [cartOpen, pathname, serverChecked, serverEligible]
  );

  // Cumulative active-visit timer across page views + desktop exit intent
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!serverChecked || !serverEligible) return;
    if (isWelcomeExcludedPath(pathname)) return;
    if (isOpen) return;

    const sup = isWelcomeSuppressed({
      localStore: window.localStorage,
      sessionStore: window.sessionStorage,
    });
    if (sup.suppressed) return;

    elapsedRef.current = readVisitElapsedMs(window.sessionStorage);
    let lastTickAt = Date.now();

    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.min(1000, Math.max(0, now - lastTickAt));
      lastTickAt = now;

      if (document.hidden || isWelcomeExcludedPath(pathname)) {
        return;
      }

      if (!hasActiveBlockingOverlay(cartOpen)) {
        elapsedRef.current += delta;
        writeVisitElapsedMs(window.sessionStorage, elapsedRef.current);
      }

      if (elapsedRef.current >= WELCOME_DELAY_MS) {
        if (tryOpenPopup("timer")) {
          window.clearInterval(intervalId);
        }
      }
    }, 500);

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY > 12) return;
      const isDesktop =
        window.matchMedia("(pointer: fine)").matches || window.innerWidth >= 1024;
      if (!isDesktop) return;
      if (elapsedRef.current < WELCOME_EXIT_INTENT_MIN_ELAPSED_MS) return;
      tryOpenPopup("exit_intent");
    };

    document.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [cartOpen, isOpen, pathname, serverChecked, serverEligible, tryOpenPopup]);

  const closePopup = useCallback(
    (reason: "close_button" | "escape" | "backdrop" | "cta_navigation" | "policy_navigation") => {
      if (!isOpenRef.current) return;
      isOpenRef.current = false;
      setIsOpen(false);

      if (!convertedCode && typeof window !== "undefined") {
        recordWelcomeDismissal(window.localStorage, window.sessionStorage);
        trackPopupEvent("popup_dismissed", {
          offer_code: "WELCOME10",
          dismiss_reason: reason,
          page_path: pathname,
        });
      }

      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && typeof prev.focus === "function" && prev.isConnected) {
        window.requestAnimationFrame(() => prev.focus());
      }
    },
    [convertedCode, pathname]
  );

  // Focus trap + Escape close while modal is open
  useEffect(() => {
    if (!isOpen) return;

    const focusTarget = convertedCode ? closeButtonRef.current : emailInputRef.current;
    const focusTimer = window.setTimeout(() => {
      (focusTarget || closeButtonRef.current)?.focus();
    }, 40);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closePopup("escape");
        return;
      }

      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);

      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closePopup, convertedCode, isOpen]);

  async function tryCopyCode(code: string) {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        setClipboardCopied(true);
        return true;
      }
    } catch {
      // Clipboard blocked or unavailable
    }
    setClipboardCopied(false);
    return false;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address to unlock your code.");
      emailInputRef.current?.focus();
      return;
    }

    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await fetch(apiUrl("/api/welcome-offer"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          preference,
          page: pathname,
          website: honeypot,
          clientInfo: {
            screen:
              typeof window !== "undefined"
                ? `${window.screen.width}x${window.screen.height}`
                : undefined,
          },
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        alreadySubscribed?: boolean;
        firstOrderIneligible?: boolean;
        bestFit?: WelcomePreferenceOption;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        if (data.firstOrderIneligible && typeof window !== "undefined") {
          window.localStorage.setItem(WELCOME_STORAGE_KEYS.hasOrdered, "1");
        }
        setErrorMsg(
          data.error || "Unable to issue your welcome code right now. Please try again."
        );
        return;
      }

      const code = data.code || "WELCOME10";
      const resolvedDest = data.bestFit || getBestFitDestination(preference);

      if (typeof window !== "undefined") {
        recordWelcomeConversion(window.localStorage, window.sessionStorage);
        window.dispatchEvent(new CustomEvent("octopus-coupon-updated", { detail: { code } }));
      }

      await tryCopyCode(code);
      setBestFit(resolvedDest);
      setConvertedMessage(
        data.message ||
          "Your 10% welcome code is saved for checkout and on its way to your inbox."
      );
      setConvertedCode(code);

      trackPopupEvent("popup_converted", {
        offer_code: code,
        preference: preference || "none",
        trigger_source: triggerSourceRef.current,
        duplicate_request: Boolean(data.alreadySubscribed),
        page_path: pathname,
      });
    } catch {
      setErrorMsg("Network hiccup while connecting. Please try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen) return null;

  const targetCollection = bestFit || getBestFitDestination(preference);

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:p-4 bg-[#141210]/55 backdrop-blur-[2px] motion-safe:transition-opacity"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closePopup("backdrop");
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-offer-heading"
        aria-describedby="welcome-offer-description"
        className="relative w-full max-w-[420px] max-h-[88dvh] overflow-y-auto rounded-[16px] bg-white border border-[#E8E6E1] shadow-[0_24px_60px_rgba(20,18,16,0.28)] text-[#242424] motion-safe:transition-transform motion-safe:duration-200"
      >
        {/* Brand Top Accent Banner */}
        <div className="bg-[#1F1D1B] text-white px-5 py-3.5 border-b-2 border-[#9A7953] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#D4AF7A]">
            <Sparkles size={13} aria-hidden="true" />
            <span>First Order Privilege</span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => closePopup("close_button")}
            aria-label="Close welcome offer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#C8C2B8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {!convertedCode ? (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-2">
                <h2
                  id="welcome-offer-heading"
                  className="font-serif text-[26px] sm:text-[29px] leading-[1.15] font-semibold text-[#1F1D1B]"
                >
                  Take 10% Off Your First Fragrance
                </h2>
                <p
                  id="welcome-offer-description"
                  className="text-[13px] sm:text-[13.5px] leading-relaxed text-[#5C5954]"
                >
                  Unlock <strong className="text-[#1F1D1B]">10% OFF your first order</strong> plus{" "}
                  <strong className="text-[#1F1D1B]">Free Pan-India Shipping</strong> with no minimum cart value on 16,400+ factory-sealed perfumes.
                </p>
              </div>

              {/* Optional Preference Chips */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#777777] mb-2">
                  Pick your scent mood <span className="font-normal lowercase text-[#96928B]">(optional)</span>
                </p>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Fragrance category preferences">
                  {WELCOME_PREFERENCE_OPTIONS.map((opt) => {
                    const selected = preference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setPreference((prev) => (prev === opt.id ? "" : opt.id))}
                        className={`rounded-full px-3 py-1.5 text-[11.5px] font-medium border transition-colors cursor-pointer ${
                          selected
                            ? "bg-[#1F1D1B] text-white border-[#1F1D1B]"
                            : "bg-[#F7F6F3] text-[#3E3C38] border-[#E8E6E1] hover:border-[#9A7953]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Honeypot field invisible to human users */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="welcome-website-field">Leave blank</label>
                <input
                  id="welcome-website-field"
                  type="text"
                  name="website"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              {/* Email Input */}
              <div className="space-y-1.5">
                <label htmlFor="welcome-offer-email" className="sr-only">
                  Email address
                </label>
                <input
                  ref={emailInputRef}
                  id="welcome-offer-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="Enter your email for 10% off..."
                  aria-invalid={Boolean(errorMsg)}
                  aria-describedby={errorMsg ? "welcome-offer-error" : "welcome-offer-consent"}
                  className="w-full rounded-[8px] border border-[#D4CFC7] bg-[#FAF9F6] px-3.5 py-3 text-sm text-[#1F1D1B] placeholder:text-[#96928B] focus:border-[#9A7953] focus:bg-white focus:outline-none"
                />
                {errorMsg && (
                  <p id="welcome-offer-error" role="alert" className="text-xs font-semibold text-[#B83232]">
                    {errorMsg}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full btn-luxury-primary py-3.5 text-xs tracking-[0.16em] disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    <span>Unlocking WELCOME10...</span>
                  </>
                ) : (
                  <span>Unlock 10% Off + Free Shipping</span>
                )}
              </button>

              <p
                id="welcome-offer-consent"
                className="text-[11px] leading-relaxed text-[#6E6A63]"
              >
                By entering your email, you consent to receive your one-time first-order code and curated fragrance updates from Octopus Perfumes in accordance with our{" "}
                <Link
                  href="/pages/privacy-policy"
                  onClick={() => closePopup("policy_navigation")}
                  className="font-semibold text-[#9A7953] underline hover:text-[#7F6240]"
                >
                  Privacy Policy
                </Link>
                . Unsubscribe anytime.
              </p>

              <div className="pt-2 border-t border-[#E8E6E1] flex items-center justify-between text-[11px] text-[#5C5954]">
                <span className="inline-flex items-center gap-1.5">
                  <Truck size={13} className="text-[#9A7953]" aria-hidden="true" />
                  Free Shipping, No Min.
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={13} className="text-[#347A54]" aria-hidden="true" />
                  100% Sealed Original
                </span>
              </div>
            </form>
          ) : (
            <div className="space-y-4 text-center">
              <div className="mx-auto w-11 h-11 rounded-full bg-[#F5EFE6] border border-[#E5D3B3] flex items-center justify-center text-[#9A7953]">
                <Gift size={20} aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <h2
                  id="welcome-offer-heading"
                  className="font-serif text-[25px] leading-tight font-semibold text-[#1F1D1B]"
                >
                  Your Welcome Code Is Ready
                </h2>
                <p id="welcome-offer-description" className="text-[13px] text-[#5C5954]">
                  {convertedMessage}
                </p>
              </div>

              {/* Coupon Code Box */}
              <div className="rounded-[10px] border border-dashed border-[#9A7953] bg-[#F7F6F3] px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="text-left">
                  <span className="block text-[10px] uppercase tracking-[0.16em] text-[#7F6240] font-bold">
                    Auto-Applied at Checkout
                  </span>
                  <span className="font-mono text-lg font-bold tracking-[0.16em] text-[#1F1D1B]">
                    {convertedCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void tryCopyCode(convertedCode)}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#D4CFC7] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1D1B] hover:border-[#9A7953] transition-colors cursor-pointer"
                >
                  {clipboardCopied ? (
                    <>
                      <Check size={13} className="text-[#347A54]" aria-hidden="true" />
                      <span className="text-[#347A54]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} aria-hidden="true" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>

              <Link
                href={targetCollection.href}
                onClick={() => closePopup("cta_navigation")}
                className="w-full btn-luxury-primary py-3.5 text-xs tracking-[0.16em]"
              >
                {targetCollection.ctaLabel} &rarr;
              </Link>

              <p className="text-[11px] text-[#6E6A63] leading-relaxed">
                10% off your first order &middot; Free shipping with no minimum cart value &middot; Limit 1 promo code per order.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
