"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Lock, RefreshCw, ShieldCheck } from "@/components/icons";
import { apiUrl } from "@/lib/api";

type RazorpayWidgetInstance = {
  open: () => void;
  close?: () => void;
  on?: (event: string, cb: (res: unknown) => void) => void;
};

type RazorpayWidgetConstructor = new (
  options: Record<string, unknown>,
) => RazorpayWidgetInstance;

function getWindowRazorpay(): RazorpayWidgetConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Razorpay?: RazorpayWidgetConstructor }).Razorpay;
}

const RAZORPAY_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpayCheckoutScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("Browser environment required"));
      return;
    }
    if (getWindowRazorpay()) {
      resolve();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`,
    );
    if (existing) {
      if (getWindowRazorpay()) {
        resolve();
        return;
      }
      const onLoad = () => resolve();
      const onError = () => reject(new Error("Unable to load Razorpay Checkout"));
      existing.addEventListener("load", onLoad, { once: true });
      existing.addEventListener("error", onError, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Unable to load Razorpay Checkout"));
    document.head.appendChild(script);
  });
}

function resolveTargetOrigin(returnUrl: string | null): string {
  if (!returnUrl) return "*";
  try {
    const parsed = new URL(returnUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.origin;
    }
  } catch {
    // Fall back to wildcard if invalid returnUrl
  }
  return "*";
}

function RazorpayProxyContent() {
  const searchParams = useSearchParams();
  const launchedRef = useRef(false);

  const [status, setStatus] = useState<
    "initializing" | "open" | "verifying" | "dismissed" | "error"
  >("initializing");
  const [errorMessage, setErrorMessage] = useState<string>("");

  const orderId = searchParams.get("orderId") || `ORD-${Date.now()}`;
  const orderNumber = searchParams.get("orderNumber") || orderId;
  const queryKey = searchParams.get("key") || "";
  const queryRazorpayOrderId = searchParams.get("razorpayOrderId") || "";
  const rawAmountParam = searchParams.get("amount") || "";
  const currency = searchParams.get("currency") || "INR";
  const customerName = searchParams.get("name") || "Customer";
  const customerEmail = searchParams.get("email") || "";
  const customerPhone = (searchParams.get("phone") || "").replace(/\D/g, "").slice(-10);
  const description = searchParams.get("description") || `Order ${orderNumber}`;
  const brandName = searchParams.get("brandName") || "HYPHEN Skincare";
  const brandLogo = searchParams.get("brandLogo") || "https://shophyphen.in/icon-512x512.png";
  const themeColor = searchParams.get("themeColor") || "#121212";
  const returnUrl = searchParams.get("returnUrl");
  const isOrganic = searchParams.get("organic") === "1" || searchParams.get("embed") === "true";
  const brandSlug = searchParams.get("brand") || "octopusperfumes";

  const postToParent = useCallback(
    (payload: Record<string, unknown>) => {
      if (typeof window === "undefined" || !window.parent || window.parent === window) {
        return;
      }
      const targetOrigin = resolveTargetOrigin(returnUrl);
      try {
        window.parent.postMessage(payload, targetOrigin);
      } catch {
        window.parent.postMessage(payload, "*");
      }
    },
    [returnUrl],
  );

  const launchRazorpay = useCallback(async () => {
    setStatus("initializing");
    setErrorMessage("");

    try {
      await loadRazorpayCheckoutScript();
      const RazorpayCtor = getWindowRazorpay();
      if (!RazorpayCtor) {
        throw new Error("Razorpay checkout SDK failed to initialize.");
      }

      let activeKey = queryKey;
      let activeRzpOrderId = queryRazorpayOrderId;
      let activeAmountPaise = Number(rawAmountParam);
      let activeCurrency = currency;

      if (!activeKey || !activeRzpOrderId) {
        const amountRupees =
          Number.isFinite(activeAmountPaise) && activeAmountPaise >= 100
            ? Math.max(1, Number((activeAmountPaise / 100).toFixed(2)))
            : Math.max(1, Number(rawAmountParam || 1));

        const res = await fetch(apiUrl("/api/razorpay/create-order"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId,
            amount: amountRupees,
            name: customerName,
            email: customerEmail,
            phone: customerPhone,
            productinfo: description,
            storefront: brandSlug,
            skipExternalNotify: isOrganic,
          }),
        });

        const data = (await res.json()) as {
          key?: string;
          razorpayOrderId?: string;
          amount?: number;
          currency?: string;
          error?: string;
        };

        if (!res.ok || !data.key || !data.razorpayOrderId) {
          throw new Error(data.error || "Unable to create Razorpay payment session.");
        }

        activeKey = data.key;
        activeRzpOrderId = data.razorpayOrderId;
        activeAmountPaise = Number(data.amount || Math.round(amountRupees * 100));
        activeCurrency = data.currency || "INR";
      } else if (!Number.isFinite(activeAmountPaise) || activeAmountPaise < 100) {
        activeAmountPaise = 100;
      }

      const rzp = new RazorpayCtor({
        key: activeKey,
        amount: Math.round(activeAmountPaise),
        currency: activeCurrency,
        name: brandName,
        description,
        image: brandLogo,
        order_id: activeRzpOrderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },
        notes: {
          orderId,
          orderNumber,
          storefront: brandName,
        },
        theme: {
          color: themeColor,
          backdrop_color: "rgba(18, 18, 18, 0.72)",
        },
        modal: {
          ondismiss: () => {
            setStatus("dismissed");
            postToParent({
              type: "RAZORPAY_DISMISSED",
              orderId,
              orderNumber,
              razorpayOrderId: activeRzpOrderId,
            });
          },
          escape: true,
          backdropclose: false,
          confirm_close: true,
        },
        handler: (response: {
          razorpay_order_id?: string;
          razorpay_payment_id?: string;
          razorpay_signature?: string;
        }) => {
          setStatus("verifying");
          postToParent({
            type: "RAZORPAY_SUCCESS",
            orderId,
            orderNumber,
            razorpay_order_id: response.razorpay_order_id || activeRzpOrderId,
            razorpay_payment_id: response.razorpay_payment_id || "",
            razorpay_signature: response.razorpay_signature || "",
          });
        },
      });

      rzp.on?.("payment.failed", (failureRes: unknown) => {
        const failure = (failureRes || {}) as {
          error?: { description?: string; reason?: string; code?: string };
        };
        const reason =
          failure?.error?.description ||
          failure?.error?.reason ||
          "Payment could not be completed.";
        setErrorMessage(reason);
        setStatus("error");
        postToParent({
          type: "RAZORPAY_FAILED",
          orderId,
          orderNumber,
          razorpayOrderId: activeRzpOrderId,
          reason,
          error: failure?.error || null,
        });
      });

      setStatus("open");
      postToParent({
        type: "RAZORPAY_OPENED",
        orderId,
        orderNumber,
        razorpayOrderId: activeRzpOrderId,
      });
      rzp.open();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to launch secure payment window.";
      setErrorMessage(message);
      setStatus("error");
      postToParent({
        type: "RAZORPAY_FAILED",
        orderId,
        orderNumber,
        reason: message,
      });
    }
  }, [
    brandLogo,
    brandName,
    currency,
    customerEmail,
    customerName,
    customerPhone,
    description,
    orderId,
    orderNumber,
    postToParent,
    queryKey,
    queryRazorpayOrderId,
    rawAmountParam,
    themeColor,
  ]);

  useEffect(() => {
    if (launchedRef.current) return;
    launchedRef.current = true;
    void launchRazorpay();
  }, [launchRazorpay]);

  if (isOrganic && (status === "initializing" || status === "open" || status === "verifying")) {
    return <div className="fixed inset-0 bg-transparent pointer-events-none" aria-hidden="true" />;
  }

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-[#121212]/75 px-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-white p-6 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D8F151] text-[#121212]">
          {status === "error" ? (
            <AlertCircle className="h-6 w-6 text-red-700" />
          ) : (
            <Lock className="h-5 w-5" />
          )}
        </div>

        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500">
          {brandName}
        </p>

        {status === "error" ? (
          <>
            <h1 className="mt-1.5 text-lg font-extrabold text-[#121212]">
              Payment Could Not Open
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              {errorMessage || "Please retry opening Razorpay Checkout."}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => void launchRazorpay()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#121212] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-neutral-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Payment
              </button>
              <button
                type="button"
                onClick={() =>
                  postToParent({
                    type: "RAZORPAY_DISMISSED",
                    orderId,
                    orderNumber,
                  })
                }
                className="inline-flex w-full items-center justify-center rounded-full border border-neutral-300 px-5 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
              >
                Return to Checkout
              </button>
            </div>
          </>
        ) : status === "dismissed" ? (
          <>
            <h1 className="mt-1.5 text-lg font-extrabold text-[#121212]">
              Payment Cancelled
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Your order is still saved. Retry anytime or return to checkout.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => void launchRazorpay()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#121212] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-neutral-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Open Payment Window
              </button>
            </div>
          </>
        ) : status === "verifying" ? (
          <>
            <h1 className="mt-1.5 text-lg font-extrabold text-[#121212]">
              Confirming Your Order
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              Verifying payment signature with {brandName}...
            </p>
            <div className="mx-auto mt-5 h-7 w-7 animate-spin rounded-full border-2 border-[#121212] border-t-transparent" />
          </>
        ) : (
          <>
            <h1 className="mt-1.5 text-lg font-extrabold text-[#121212]">
              {status === "open"
                ? "Complete Your Payment"
                : "Opening Secure Razorpay Checkout"}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-neutral-600">
              256-bit SSL encrypted UPI, Cards, Netbanking &amp; Wallets
            </p>
            <div className="mx-auto mt-5 h-7 w-7 animate-spin rounded-full border-2 border-[#121212] border-t-transparent" />
          </>
        )}

        <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 text-[11px] font-medium text-neutral-600">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          Secured by Razorpay
        </div>
      </div>
    </div>
  );
}

export default function RazorpayProxyPage() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-[#121212]/75 px-4">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#D8F151] border-t-transparent" />
        </div>
      }
    >
      <RazorpayProxyContent />
    </Suspense>
  );
}
