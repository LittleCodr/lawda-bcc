"use client";

import { useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { apiUrl } from '@/lib/api';

function ProxyForm() {
  const searchParams = useSearchParams();
  const [payuParams, setPayuParams] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const rawTxnid = searchParams.get('txnid') || searchParams.get('order_id') || searchParams.get('orderId');
  const txnid = rawTxnid ? rawTxnid.replace(/^#/, '').trim() : '';
  const rawAmount = searchParams.get('amount');
  const productinfo = searchParams.get('productinfo') || 'SARKAR Perfumes Order';
  const firstname = searchParams.get('firstname') || searchParams.get('name') || 'Customer';
  const email = (searchParams.get('email') || 'customer@sarkarperfumes.shop').trim();
  const phone = searchParams.get('phone') || '';
  const udf1 = searchParams.get('udf1') || 'sarkarperfumes';
  const udf2 = searchParams.get('udf2') || '';

  const isAdmin = ["littlecodr@gmail.com", "hello@buyoctopusperfume.in", "support@buyoctopusperfume.in"].includes(email.toLowerCase());
  const effectiveAmount = isAdmin ? "1.00" : (rawAmount || "1.00");

  useEffect(() => {
    if (!txnid || !rawAmount) {
      setError("Missing required payment details (Order ID or Amount)");
      return;
    }

    const getHash = async () => {
      try {
        const response = await fetch(apiUrl('/api/payu/hash'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            txnid,
            amount: effectiveAmount,
            productinfo,
            firstname,
            email,
            phone: phone || '',
            udf1: udf1 || 'sarkarperfumes',
            udf2: udf2 || '',
            udf3: 'sarkarperfumes',
          }),
        });

        const data = await response.json();
        if (data.hash && data.key) {
          setPayuParams(data);
        } else {
          setError(data.error || "Failed to generate hash");
        }
      } catch {
        setError("Error communicating with server");
      }
    };

    getHash();
  }, [txnid, rawAmount, effectiveAmount, productinfo, firstname, email, phone, udf1, udf2]);

  useEffect(() => {
    if (payuParams && formRef.current) {
      formRef.current.submit();
    }
  }, [payuParams]);

  if (error) {
    return (
      <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black p-4 font-sans text-white">
        <div className="max-w-md w-full bg-neutral-950 rounded-2xl shadow-xl p-8 text-center border border-neutral-800 flex flex-col items-center">
          <h1 className="text-xl font-bold text-[#d4af37] mb-2">Payment Error</h1>
          <p className="text-neutral-400 mb-6 text-sm">{error}</p>
          <button
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.top
                  ? (window.top.location.href = 'https://sarkarperfumes.shop/checkout')
                  : (window.location.href = 'https://sarkarperfumes.shop/checkout');
              }
            }}
            className="w-full py-3 px-4 bg-[#d4af37] text-black rounded-xl font-bold shadow-lg hover:opacity-90 transition"
          >
            Return to Checkout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black">
      {payuParams && (
        <form ref={formRef} action={payuParams.action || "https://secure.payu.in/_payment"} method="POST" target="_top" className="hidden">
          {Object.entries(payuParams).map(([name, val]) => (
            name !== "action" && <input key={name} type="hidden" name={name} value={String(val ?? '')} />
          ))}
        </form>
      )}
    </div>
  );
}

export default function SarkarPerfumesProxyPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-black" />}>
      <ProxyForm />
    </Suspense>
  );
}
