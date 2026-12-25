"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiUrl } from "@/lib/api";

function HyphenPayUProxyForm() {
  const searchParams = useSearchParams();
  const [payuParams, setPayuParams] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submittedRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const rawTxnid =
    searchParams.get("txnid") ||
    searchParams.get("order_id") ||
    searchParams.get("orderId") ||
    "";
  const txnid = rawTxnid.replace(/^#/, "").trim();
  const rawAmount = searchParams.get("amount") || "";
  const productinfo = searchParams.get("productinfo") || "HYPHEN Skincare Order";
  const firstname = searchParams.get("firstname") || searchParams.get("name") || "Customer";
  const email = (searchParams.get("email") || "customer@shophyphen.in").trim();
  const phone = searchParams.get("phone") || "9999999999";
  const udf1 = searchParams.get("udf1") || "shophyphen";
  const udf2 = searchParams.get("udf2") || searchParams.get("orderId") || txnid;
  const udf3 = searchParams.get("udf3") || "";
  const udf4 = searchParams.get("udf4") || "shophyphen";

  const isAdmin = ["littlecodr@gmail.com", "hello@buyoctopusperfume.in", "support@buyoctopusperfume.in"].includes(
    email.toLowerCase()
  );
  const effectiveAmount = isAdmin ? "1.00" : rawAmount || "1.00";

  useEffect(() => {
    if (!txnid || !rawAmount) {
      setError("Missing required payment parameters (Order ID or Amount).");
      return;
    }

    let cancelled = false;

    const getHash = async () => {
      try {
        const response = await fetch(apiUrl("/api/payu/hash"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            txnid,
            amount: effectiveAmount,
            productinfo,
            firstname,
            email,
            phone,
            udf1,
            udf2,
            userId: udf2,
            udf3,
            udf4,
          }),
        });

        const data = (await response.json()) as Record<string, string>;
        if (cancelled) return;

        if (data.hash && data.key) {
          setPayuParams(data);
        } else {
          setError(data.error || "Failed to generate PayU secure hash.");
        }
      } catch {
        if (!cancelled) {
          setError("Unable to reach PayU payment gateway server.");
        }
      }
    };

    void getHash();
    return () => {
      cancelled = true;
    };
  }, [txnid, rawAmount, effectiveAmount, productinfo, firstname, email, phone, udf1, udf2, udf3, udf4]);

  useEffect(() => {
    if (payuParams && formRef.current && !submittedRef.current) {
      submittedRef.current = true;
      formRef.current.submit();
    }
  }, [payuParams]);

  if (error) {
    return (
      <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-[#121212] p-4 font-sans text-white">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-neutral-950 p-8 text-center shadow-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D8F151]">
            HYPHEN Skincare
          </p>
          <h1 className="mt-2 text-xl font-bold text-white">Payment Initialization Error</h1>
          <p className="mt-2 text-sm text-neutral-300">{error}</p>
          <button
            type="button"
            onClick={() => {
              const target = "https://shophyphen.in/checkout/";
              if (window.top) {
                window.top.location.href = target;
              } else {
                window.location.href = target;
              }
            }}
            className="mt-6 w-full rounded-full bg-[#D8F151] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#121212] transition hover:opacity-90"
          >
            Return to HYPHEN Checkout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-[#121212] p-4 font-sans text-white">
      <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-neutral-950 p-7 text-center shadow-2xl">
        <span className="inline-block rounded-full border border-[#D8F151]/35 bg-[#D8F151]/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D8F151]">
          HYPHEN™ Encrypted Pay
        </span>
        <div className="mx-auto mt-5 h-8 w-8 animate-spin rounded-full border-2 border-[#D8F151] border-t-transparent" />
        <h1 className="mt-4 text-lg font-semibold text-white">
          Redirecting to PayU Checkout
        </h1>
        <p className="mt-1.5 text-xs text-neutral-400">
          256-bit SSL secured UPI, Cards, NetBanking &amp; Wallets
        </p>
      </div>
      {payuParams && (
        <form
          ref={formRef}
          action={payuParams.action || "https://secure.payu.in/_payment"}
          method="POST"
          target="_top"
          className="hidden"
        >
          {Object.entries(payuParams).map(
            ([name, val]) =>
              name !== "action" && (
                <input key={name} type="hidden" name={name} value={String(val ?? "")} />
              )
          )}
        </form>
      )}
    </div>
  );
}

export default function HyphenPayUProxyPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 z-[99999] bg-[#121212]" />}>
      <HyphenPayUProxyForm />
    </Suspense>
  );
}
