"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import Script from "next/script";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, CheckCircle2, Sparkles, ChevronUp, ChevronDown, ShoppingBag, X, Loader2, AlertCircle } from "lucide-react";
import { useCartStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { logAppEvent, db, auth } from "@/lib/firebase";
import { trackEcommerceEvent } from "@/lib/analytics";
import { getCartSessionId } from "@/lib/cart-tracker";
import { doc, setDoc } from "firebase/firestore";
import { CheckoutSkeleton } from "@/components/Skeleton";
import ShimmerImage from "@/components/ShimmerImage";
import { computeOrderPricing, evaluateCheckoutPromo, WELCOME_OFFER_CODE } from "@/lib/coupon-offers";
import { apiUrl } from "@/lib/api";
import { openCashfreeModal } from "@/lib/cashfree-modal";
import { COMPLIMENTARY_GIFT } from "@/lib/site-config";

interface BoltTxnResponse {
  txnStatus?: string;
  status?: string;
  txnid?: string;
  mihpayid?: string;
  mode?: string;
  error_Message?: string;
  field9?: string;
  message?: string;
}

interface BoltPayload {
  key: string;
  txnid: string;
  hash: string;
  amount: string;
  firstname: string;
  email: string;
  phone: string;
  productinfo: string;
  surl: string;
  furl: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
  mode?: string;
}

const ACTIVE_GATEWAY: "cashfree" | "razorpay" | "payu" =
  process.env.NEXT_PUBLIC_PAYMENT_GATEWAY === "razorpay"
    ? "razorpay"
    : process.env.NEXT_PUBLIC_PAYMENT_GATEWAY === "payu"
    ? "payu"
    : "cashfree";

const GATEWAY_LABEL =
  ACTIVE_GATEWAY === "cashfree"
    ? "Cashfree"
    : ACTIVE_GATEWAY === "razorpay"
    ? "Razorpay"
    : "PayU";

interface BoltSDK {
  launch: (
    data: BoltPayload,
    handlers: {
      responseHandler: (boltObj: { response?: BoltTxnResponse; message?: string }) => void;
      catchException: (err: { message?: string } | Error) => void;
    }
  ) => void;
}

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (response: RazorpayFailureResponse) => void) => void;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  image?: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: {
    ondismiss?: () => void;
    confirm_close?: boolean;
  };
}

interface RazorpayConstructor {
  new (options: RazorpayOptions): RazorpayInstance;
}

declare global {
  interface Window {
    bolt?: BoltSDK;
    Razorpay?: RazorpayConstructor;
  }
}

const emptySub = () => () => {};

interface DisplayCheckoutItem {
  id: string;
  cartItemId?: string;
  title: string;
  price: number;
  image: string;
  variantId?: string;
  variantTitle?: string;
  customName?: string;
  customPhotoUrl?: string;
  customFont?: string;
  isGift?: boolean;
  isFree?: boolean;
  quantity: number;
}

export default function CheckoutPage() {
  const { items, totalPrice, clearCart, autoDiscountPercentage: getAutoDiscountPercentage } = useCartStore();
  const { user, loading: authLoading, loginAnonymously } = useAuth();
  const router = useRouter();
  const mounted = useSyncExternalStore(emptySub, () => true, () => false);

  const freeTesterGift = items.length > 0 ? [
    {
      id: COMPLIMENTARY_GIFT.id,
      cartItemId: COMPLIMENTARY_GIFT.id,
      title: `FREE ${COMPLIMENTARY_GIFT.title}`,
      price: 0,
      image: COMPLIMENTARY_GIFT.image,
      variantTitle: COMPLIMENTARY_GIFT.subtitle,
      isGift: false,
      isFree: true,
      quantity: 1
    }
  ] : [];
  
  const allDisplayItems = [...items, ...freeTesterGift];


  const [loading, setLoading] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [verifyingSuccess, setVerifyingSuccess] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);
  const [checkoutStage, setCheckoutStage] = useState<1 | 2 | 3>(1);
  const boltFailedRef = useRef(false);
  const razorpayFailedRef = useRef(false);
  const [paymentMethod] = useState<"prepaid">("prepaid");
  const [deliveryMethod, setDeliveryMethod] = useState<"standard" | "international">("standard");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zip: "",
    country: "India",
  });
  const [fetchingPin, setFetchingPin] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [promoValidating, setPromoValidating] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const baseTotal = totalPrice();
  const paidItemCount = items.reduce((acc, item) => acc + Math.max(0, Math.floor(item.quantity || 0)), 0);
  const cartDiscountPercent = getAutoDiscountPercentage ? getAutoDiscountPercentage() : 0;
  const pricingSummary = computeOrderPricing({
    subtotal: baseTotal,
    paidItemCount,
    promoCode: promoApplied ? promoCode : "",
    deliveryMethod,
  });
  const cartAutoDiscount = pricingSummary.autoDiscountAmount;
  const deliveryFee = pricingSummary.shippingFee;
  const evaluatedPromo = promoApplied ? evaluateCheckoutPromo(promoCode, baseTotal) : null;
  const promoDiscountAmount = pricingSummary.promoDiscountAmount;
  const totalDiscount = pricingSummary.totalDiscount;
  const isAdmin = user?.email && ["littlecodr@gmail.com", "srijanrai966@gmail.com", "coderdracwound@gmail.com"].includes(user.email.toLowerCase());
  const finalTotal = isAdmin ? 1 : pricingSummary.finalTotal;
  const loggedBeginCheckout = useRef(false);

  const validatePromoOnServer = async (
    candidateCode: string,
    opts?: { silentFail?: boolean }
  ): Promise<boolean> => {
    const localEval = evaluateCheckoutPromo(candidateCode, baseTotal);
    if (!localEval.valid) {
      if (!opts?.silentFail) setPromoError(localEval.error);
      return false;
    }

    if (localEval.code !== WELCOME_OFFER_CODE) {
      setPromoCode(localEval.code);
      setPromoApplied(true);
      setPromoError("");
      return true;
    }

    setPromoValidating(true);
    try {
      const res = await fetch(apiUrl("/api/promo/validate"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: localEval.code,
          items: items.map((i) => ({
            id: i.id,
            variantId: i.variantId,
            quantity: i.quantity,
            isFree: false,
          })),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          userId: user?.uid || "",
          deliveryMethod,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        valid?: boolean;
        code?: string;
        error?: string;
      } | null;

      if (data && data.valid === false) {
        setPromoApplied(false);
        setPromoError(data.error || "WELCOME10 is only valid on your first order.");
        try {
          window.localStorage.removeItem("octopus_pending_coupon");
        } catch {
          // ignore
        }
        return false;
      }

      setPromoCode(localEval.code);
      setPromoApplied(true);
      setPromoError("");
      return true;
    } catch {
      // Fallback gracefully on transient network issue while final check remains enforced server-side on payment
      setPromoCode(localEval.code);
      setPromoApplied(true);
      setPromoError("");
      return true;
    } finally {
      setPromoValidating(false);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const applyPending = () => {
      const params = new URLSearchParams(window.location.search);
      const urlCode = (params.get("coupon") || params.get("code") || "").trim().toUpperCase();
      let pendingCode = "";
      try {
        pendingCode = (window.localStorage.getItem("octopus_pending_coupon") || "").trim().toUpperCase();
      } catch {
        pendingCode = "";
      }
      const candidateCode = urlCode || pendingCode;
      if (!candidateCode || baseTotal <= 0) return;

      void validatePromoOnServer(candidateCode, { silentFail: true });
    };

    const raf = requestAnimationFrame(applyPending);
    window.addEventListener("octopus-coupon-updated", applyPending);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("octopus-coupon-updated", applyPending);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseTotal]);

  useEffect(() => {
    if (!promoApplied || promoCode !== WELCOME_OFFER_CODE) return;
    const cleanEmail = formData.email.trim();
    if (!cleanEmail.includes("@")) return;
    const timer = window.setTimeout(() => {
      void validatePromoOnServer(WELCOME_OFFER_CODE);
    }, 500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.email, formData.phone, promoApplied, promoCode]);

  useEffect(() => {
    if (!authLoading && !user) {
      loginAnonymously().catch(console.error);
    }
  }, [user, authLoading, loginAnonymously]);

  useEffect(() => {
    if (formData.country === "India" && formData.zip.length === 6) {
      const fetchPinDetails = async () => {
        setFetchingPin(true);
        try {
          const res = await fetch(`https://api.postalpincode.in/pincode/${formData.zip}`);
          const data = await res.json();
          if (data && data[0] && data[0].Status === "Success" && data[0].PostOffice && data[0].PostOffice.length > 0) {
            const po = data[0].PostOffice[0];
            setFormData(prev => ({
              ...prev,
              city: po.District || po.Block || po.Region,
              state: po.State
            }));
          }
        } catch (e) {
          console.error("Error fetching PIN code", e);
        } finally {
          setFetchingPin(false);
        }
      };
      fetchPinDetails();
    }
  }, [formData.zip, formData.country]);

  useEffect(() => {
    if (items.length > 0 && !loggedBeginCheckout.current) {
      trackEcommerceEvent("begin_checkout", {
        currency: "INR",
        value: finalTotal,
        items: (allDisplayItems as DisplayCheckoutItem[]).map((i) => ({
          item_id: i.id,
          item_name: i.title,
          quantity: i.quantity,
          price: i.price,
          item_variant: i.variantTitle,
        })),
      });
      loggedBeginCheckout.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, finalTotal]);

  if (!mounted) {
    return <CheckoutSkeleton />;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-32 text-center bg-stone-50 min-h-screen">
        <h1 className="font-serif text-4xl mb-6 text-stone-900">Your Cart is Empty</h1>
        <p className="text-stone-500 mb-10">Add items to your cart before proceeding to checkout.</p>
        <button
          onClick={() => router.push("/collections/all")}
          className="bg-stone-900 text-white px-8 py-4 text-xs tracking-widest uppercase hover:bg-stone-800 transition-colors"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name } = e.target;
    let value = e.target.value;
    if (name === "phone") {
      value = value.replace(/\D/g, "").slice(0, 10);
    }
    if (name === "zip") {
      value = value.replace(/\D/g, "").slice(0, 6);
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();

    // Additional JS Validation
    if (!/^\d{10}$/.test(formData.phone.trim())) {
      toast.error("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!/^\d{6}$/.test(formData.zip.trim())) {
      toast.error("Please enter a valid 6-digit PIN code.");
      return;
    }

    setLoading(true);
    setPaymentNotice(null);
    setCheckoutStage(1);

    const submitPayuRedirectForm = (hashData: Record<string, string>) => {
      clearCart();
      const form = document.createElement("form");
      form.setAttribute("method", "post");
      form.setAttribute("action", hashData.action || "https://secure.payu.in/_payment");

      Object.keys(hashData).forEach((key) => {
        if (key !== "action") {
          const hiddenField = document.createElement("input");
          hiddenField.setAttribute("type", "hidden");
          hiddenField.setAttribute("name", key);
          hiddenField.setAttribute("value", hashData[key]);
          form.appendChild(hiddenField);
        }
      });

      document.body.appendChild(form);
      form.submit();
    };

    const waitForBolt = async (timeoutMs = 2500): Promise<BoltSDK | null> => {
      if (typeof window === "undefined") return null;
      if (window.bolt?.launch) return window.bolt;
      if (boltFailedRef.current) return null;

      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        if (window.bolt?.launch) return window.bolt;
        if (boltFailedRef.current) return null;
        await new Promise((r) => setTimeout(r, 100));
      }
      return window.bolt?.launch ? window.bolt : null;
    };

    const waitForRazorpay = async (timeoutMs = 5000): Promise<RazorpayConstructor | null> => {
      if (typeof window === "undefined") return null;
      if (window.Razorpay) return window.Razorpay;
      if (razorpayFailedRef.current) return null;

      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        if (window.Razorpay) return window.Razorpay;
        if (razorpayFailedRef.current) return null;
        await new Promise((r) => setTimeout(r, 100));
      }
      return window.Razorpay || null;
    };

    try {
      let activeUser = user || auth.currentUser;
      if (!activeUser) {
        try {
          await loginAnonymously();
          activeUser = auth.currentUser;
        } catch (authErr) {
          console.warn("Silent anonymous login fallback:", authErr);
        }
      }
      const activeUserId = activeUser?.uid || `guest_${Date.now()}`;

      trackEcommerceEvent("add_shipping_info", {
        value: finalTotal,
        shipping_tier: deliveryMethod === "international" ? "International" : "Free Express India",
        items: (allDisplayItems as DisplayCheckoutItem[]).map((i) => ({
          item_id: i.id,
          item_name: i.title,
          quantity: i.quantity,
          price: i.price,
          item_variant: i.variantTitle,
        })),
      });
      trackEcommerceEvent("add_payment_info", {
        value: finalTotal,
        payment_type: paymentMethod,
        items: (allDisplayItems as DisplayCheckoutItem[]).map((i) => ({
          item_id: i.id,
          item_name: i.title,
          quantity: i.quantity,
          price: i.price,
          item_variant: i.variantTitle,
        })),
      });

      const orderId = `ORD-${Date.now()}`;
      const payUAmount = isAdmin ? 1 : finalTotal;
      const orderTotal = finalTotal;

      if (activeUser?.uid) {
        // Associate email to anonymous account
        try {
          await setDoc(doc(db, "users", activeUser.uid), {
            email: formData.email,
            name: formData.name,
            phone: formData.phone,
            address: {
              address: formData.address,
              city: formData.city,
              state: formData.state,
              zip: formData.zip,
            },
            updatedAt: new Date()
          }, { merge: true });
        } catch (e) {
          console.warn("Could not sync user profile:", e);
        }
      }

      const orderPayload = {
        orderId,
        userId: activeUserId,
        status: "pending_payment",
        total: orderTotal,
        subtotal: baseTotal,
        amountPaid: 0,
        codBalance: 0,
        paymentMethod: "prepaid",
        deliveryMethod: deliveryMethod,
        shippingFee: deliveryFee,
        items: JSON.parse(JSON.stringify(allDisplayItems)),
        shippingDetails: formData,
        promoCode: promoApplied ? promoCode : null,
        promoDiscount: promoDiscountAmount,
        autoDiscount: cartAutoDiscount,
        discountAmount: totalDiscount,
        confirmationEmailSent: false,
        abandonedEmailSent: false,
        createdAt: new Date(),
      };

      // Write to both root orders collection and user orders subcollection
      const orderPromises = [setDoc(doc(db, "orders", orderId), orderPayload)];
      if (activeUser?.uid) {
        orderPromises.push(setDoc(doc(db, "users", activeUser.uid, "orders", orderId), orderPayload));
      }
      await Promise.all(orderPromises);
      setCheckoutStage(2);

      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem("last_order_id", orderId);
          sessionStorage.setItem("last_order_data", JSON.stringify({
            orderId,
            items: allDisplayItems,
            total: finalTotal,
            subtotal: baseTotal,
            discountAmount: totalDiscount,
            promoCode: promoApplied ? promoCode : null,
            shippingFee: deliveryFee,
            deliveryMethod,
            shipping: formData,
            createdAt: new Date().toISOString(),
          }));
        } catch {
          // Ignore storage fallback error
        }
      }

      // Fetch PayU Hash with userId in udf2 and client/shipping metadata for Telegram & Firestore tracking
      const cartSummary = items.map(i => `${i.title} (${i.quantity})`).join(", ");
      const clientInfo = typeof window !== "undefined" ? {
        screen: `${window.screen.width}x${window.screen.height}`,
        referrer: document.referrer || "Direct",
        page: window.location.pathname,
      } : undefined;
      const currentSessionId = getCartSessionId();

      const gatewayPayload = {
        orderId,
        txnid: orderId,
        amount: payUAmount,
        email: formData.email,
        phone: formData.phone,
        name: formData.name,
        firstname: formData.name,
        productinfo: cartSummary,
        cartSummary,
        userId: activeUserId,
        sessionId: currentSessionId,
        clientInfo,
        promoCode: promoApplied ? promoCode : "",
        deliveryMethod,
        shipping: {
          address: formData.address,
          city: formData.city,
          state: formData.state,
          pincode: formData.zip,
        },
        items: items.map(i => ({
          id: i.id,
          variantId: i.variantId,
          title: i.title,
          price: i.price,
          quantity: i.quantity,
          variantTitle: i.variantTitle,
        })),
      };

      if (ACTIVE_GATEWAY === "cashfree") {
        // Record checkout initiation (Telegram + cart_sessions) without blocking modal open
        fetch(apiUrl("/api/cashfree/init"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(gatewayPayload),
        }).catch(() => {});

        setCheckoutStage(3);
        setLoading(false);
        setPaymentModalOpen(true);

        openCashfreeModal({
          orderId,
          amountInr: payUAmount,
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          uid: activeUserId,
          productinfo: cartSummary || `Octopus Perfumes Order ${orderId}`,
          redirectUrl: `${window.location.origin}/checkout/success?gateway=cashfree&order_id=${encodeURIComponent(orderId)}`,
          onOpen: () => {
            setPaymentModalOpen(true);
          },
          onSuccess: (payload) => {
            setLoading(false);
            setPaymentModalOpen(false);
            setVerifyingSuccess(true);
            clearCart();
            const resolvedCfOrderId = payload.orderId || orderId;
            const resolvedPaymentId = payload.cf_payment_id || payload.paymentId || "";
            router.push(
              `/checkout/success?order_id=${encodeURIComponent(resolvedCfOrderId)}&gateway=cashfree${resolvedPaymentId ? `&cf_payment_id=${encodeURIComponent(resolvedPaymentId)}` : ""}`
            );
          },
          onDismiss: () => {
            setLoading(false);
            setPaymentModalOpen(false);
            const msg =
              "Payment window closed. Your bag and shipping details are saved — click Pay whenever you're ready.";
            setPaymentNotice(msg);
            toast("Payment cancelled. Your bag is still saved.");
          },
          onError: (err) => {
            setLoading(false);
            setPaymentModalOpen(false);
            const failMsg =
              err?.message ||
              "Your bank declined the transaction. Please retry with UPI (GPay, PhonePe, Paytm) or another card.";
            setPaymentNotice(failMsg);
            toast.error(failMsg);
            logAppEvent("payment_error", { reason: failMsg, gateway: "cashfree" });
          },
        });
        return;
      }

      if (ACTIVE_GATEWAY === "razorpay") {
        const rzpRes = await fetch(apiUrl("/api/razorpay/create-order"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(gatewayPayload),
        });

        const rzpData = await rzpRes.json();
        if (!rzpRes.ok || rzpData.error || !rzpData.razorpayOrderId || !rzpData.key) {
          throw new Error(rzpData.error || "Unable to initiate Razorpay checkout.");
        }

        setCheckoutStage(3);

        const RazorpaySDK = await waitForRazorpay(5000);
        if (!RazorpaySDK) {
          throw new Error("Could not load Razorpay Checkout. Please disable any script blocker or check your connection and try again.");
        }

        let paymentHandled = false;
        setLoading(false);
        setPaymentModalOpen(true);

        const rzp = new RazorpaySDK({
          key: String(rzpData.key),
          amount: Number(rzpData.amount),
          currency: String(rzpData.currency || "INR"),
          name: "Octopus Perfumes",
          description: (cartSummary || "Luxury Fragrance Order").slice(0, 250),
          image: "https://buyoctopusperfume.in/logo.png",
          order_id: String(rzpData.razorpayOrderId),
          prefill: {
            name: formData.name.trim(),
            email: formData.email.trim(),
            contact: formData.phone.trim(),
          },
          notes: {
            order_id: orderId,
            user_id: activeUserId,
          },
          theme: {
            color: "#141210",
          },
          handler: (response: RazorpaySuccessResponse) => {
            paymentHandled = true;
            setPaymentModalOpen(false);
            setVerifyingSuccess(true);
            clearCart();
            router.push(
              `/checkout/success?order_id=${encodeURIComponent(orderId)}&gateway=razorpay&rzp_order_id=${encodeURIComponent(response.razorpay_order_id)}&rzp_payment_id=${encodeURIComponent(response.razorpay_payment_id)}&rzp_signature=${encodeURIComponent(response.razorpay_signature)}`
            );
          },
          modal: {
            confirm_close: true,
            ondismiss: () => {
              setPaymentModalOpen(false);
              if (paymentHandled) return;
              const msg = "Payment window closed. Your bag and shipping details are saved — click Pay whenever you're ready.";
              setPaymentNotice(msg);
              toast("Payment cancelled. Your bag is still saved.");
            },
          },
        });

        rzp.on("payment.failed", (resp: RazorpayFailureResponse) => {
          paymentHandled = true;
          setPaymentModalOpen(false);
          const failMsg =
            resp?.error?.description ||
            resp?.error?.reason ||
            "Your bank declined the transaction. Please retry with UPI (GPay, PhonePe, Paytm) or another card.";
          setPaymentNotice(failMsg);
          toast.error(failMsg);
          logAppEvent("payment_error", { reason: failMsg, gateway: "razorpay" });
        });

        rzp.open();
        return;
      }

      const hashRes = await fetch(apiUrl("/api/payu/hash"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(gatewayPayload),
      });

      const hashData = await hashRes.json();
      if (hashData.error) {
        throw new Error(hashData.error);
      }

      setCheckoutStage(3);

      // PayU Bolt (on hold unless NEXT_PUBLIC_PAYMENT_GATEWAY=payu)
      const boltSdk = await waitForBolt(2500);
      if (boltSdk?.launch) {
        let fallbackTriggered = false;
        setLoading(false);
        setPaymentModalOpen(true);

        boltSdk.launch(
          {
            key: String(hashData.key),
            txnid: String(hashData.txnid),
            hash: String(hashData.hash),
            amount: String(hashData.amount),
            firstname: String(hashData.firstname),
            email: String(hashData.email),
            phone: String(hashData.phone),
            productinfo: String(hashData.productinfo),
            surl: String(hashData.surl),
            furl: String(hashData.furl),
            udf1: String(hashData.udf1 || "octopusperfumes"),
            udf2: String(hashData.udf2 || ""),
            udf3: String(hashData.udf3 || ""),
            udf4: String(hashData.udf4 || ""),
            udf5: String(hashData.udf5 || ""),
            mode: "dropout",
          },
          {
            responseHandler: (BOLT) => {
              setPaymentModalOpen(false);
              const res = BOLT?.response || {};
              const txnStatus = String(res.txnStatus || res.status || "").toUpperCase();

              if (txnStatus === "SUCCESS") {
                setVerifyingSuccess(true);
                clearCart();
                const resolvedTxn = res.txnid || orderId;
                const payuId = res.mihpayid || "";
                router.push(
                  `/checkout/success?order_id=${encodeURIComponent(orderId)}&txnid=${encodeURIComponent(resolvedTxn)}&status=success${payuId ? `&payuid=${encodeURIComponent(payuId)}` : ""}`
                );
                return;
              }

              if (txnStatus === "CANCEL") {
                const msg = "Payment window closed. Your bag and shipping details are saved — click Pay whenever you're ready.";
                setPaymentNotice(msg);
                toast("Payment cancelled. Your bag is still saved.");
                return;
              }

              const failMsg =
                res.error_Message ||
                res.field9 ||
                res.message ||
                "Your bank declined the transaction. Please retry with UPI (GPay, PhonePe, Paytm) or another card.";
              setPaymentNotice(failMsg);
              toast.error(failMsg);
              logAppEvent("payment_error", { reason: failMsg });
            },
            catchException: (err) => {
              console.warn("PayU Bolt SDK exception, falling back to hosted redirect:", err);
              setPaymentModalOpen(false);
              if (!fallbackTriggered) {
                fallbackTriggered = true;
                setLoading(true);
                setCheckoutStage(3);
                submitPayuRedirectForm(hashData);
              }
            },
          }
        );
        return;
      }

      // Fallback: standard PayU hosted redirect if Bolt script is unavailable/blocked
      submitPayuRedirectForm(hashData);

    } catch (error: unknown) {
      console.error("Error creating order:", error);
      const errMsg = error instanceof Error ? error.message : "Unknown error initiating checkout";
      logAppEvent("payment_error", {
        reason: errMsg
      });
      setPaymentNotice(errMsg);
      toast.error(errMsg || "There was an issue processing your order. Please try again.");
      setLoading(false);
      setPaymentModalOpen(false);
    }
  };

  return (
    <div className="bg-white min-h-screen pt-10 pb-36 sm:py-14">
      {ACTIVE_GATEWAY === "razorpay" ? (
        <Script
          id="razorpay-checkout"
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
          onError={() => {
            razorpayFailedRef.current = true;
          }}
        />
      ) : ACTIVE_GATEWAY === "payu" ? (
        <Script
          id="bolt"
          src="https://jssdk.payu.in/bolt/bolt.min.js"
          strategy="afterInteractive"
          bolt-color="#141210"
          bolt-logo="https://buyoctopusperfume.in/logo.png"
          onError={() => {
            boltFailedRef.current = true;
          }}
        />
      ) : null}
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">

          {/* Main Content Area */}
          <div className="lg:col-span-7">
            <div className="bg-white p-6 sm:p-10 border border-[#E8E6E1] rounded-[12px] shadow-luxury">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9A7953] mb-1">
                Step 1 of 1 · Express Checkout
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold mb-8 text-[#242424]">
                Shipping Details
              </h1>

              <form id="checkout-form" onSubmit={handlePayment} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="checkout-name" className="block text-xs font-semibold uppercase tracking-wider text-[#242424] mb-1">
                      Full Name *
                    </label>
                    <input
                      id="checkout-name"
                      required
                      minLength={3}
                      autoComplete="name"
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="fc-input px-3.5 py-2.5 text-sm"
                      placeholder="Priya Sharma"
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-email" className="block text-xs font-semibold uppercase tracking-wider text-[#242424] mb-1">
                      Email Address *
                    </label>
                    <input
                      id="checkout-email"
                      required
                      autoComplete="email"
                      type="email"
                      pattern="^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$"
                      title="Please enter a valid email address (e.g. name@domain.com)"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="fc-input px-3.5 py-2.5 text-sm"
                      placeholder="priya@example.com"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#242424] mb-0.5">
                    Mobile Number *
                  </label>
                  <p className="text-[11px] text-[#777777] mb-1.5">
                    10-digit Indian mobile number for courier SMS &amp; tracking updates
                  </p>
                  <input
                    id="checkout-phone"
                    required
                    autoComplete="tel"
                    type="tel"
                    inputMode="numeric"
                    pattern="\d{10}"
                    maxLength={10}
                    title="Please enter a valid 10-digit mobile number"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="fc-input px-3.5 py-2.5 text-sm"
                    placeholder="98XXXXXXXX"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-address" className="block text-xs font-semibold uppercase tracking-wider text-[#242424] mb-1">
                    Street Address *
                  </label>
                  <input
                    id="checkout-address"
                    required
                    minLength={5}
                    autoComplete="street-address"
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="fc-input px-3.5 py-2.5 text-sm"
                    placeholder="House/Flat No., Building, Street, Landmark"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-country" className="block text-xs font-semibold uppercase tracking-wider text-[#242424] mb-1">
                    Country
                  </label>
                  <select
                    id="checkout-country"
                    autoComplete="country-name"
                    name="country"
                    value={formData.country}
                    onChange={(e) => {
                      handleChange(e);
                      if (e.target.value !== "India") {
                        setDeliveryMethod("international");
                      } else {
                        setDeliveryMethod("standard");
                      }
                    }}
                    className="fc-input px-3.5 py-2.5 text-sm"
                  >
                    <option value="India">India</option>
                    <option value="United States">United States</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="Canada">Canada</option>
                    <option value="Australia">Australia</option>
                    <option value="United Arab Emirates">United Arab Emirates</option>
                    <option value="Singapore">Singapore</option>
                    <option value="Germany">Germany</option>
                    <option value="France">France</option>
                    <option value="Italy">Italy</option>
                    <option value="Spain">Spain</option>
                    <option value="Netherlands">Netherlands</option>
                    <option value="New Zealand">New Zealand</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label htmlFor="checkout-zip" className="block text-xs font-semibold uppercase tracking-wider text-[#242424] mb-1">
                      {formData.country === "India" ? "6-Digit PIN Code *" : "Postal / ZIP Code *"}
                    </label>
                    <div className="relative">
                      {formData.country === "India" ? (
                        <input
                          id="checkout-zip"
                          required
                          autoComplete="postal-code"
                          type="text"
                          inputMode="numeric"
                          pattern="\d{6}"
                          maxLength={6}
                          title="Please enter a valid 6-digit PIN code"
                          name="zip"
                          value={formData.zip}
                          onChange={handleChange}
                          className="fc-input px-3.5 py-2.5 text-sm"
                          placeholder="110001"
                        />
                      ) : (
                        <input
                          id="checkout-zip"
                          required
                          autoComplete="postal-code"
                          type="text"
                          minLength={3}
                          name="zip"
                          value={formData.zip}
                          onChange={handleChange}
                          className="fc-input px-3.5 py-2.5 text-sm"
                          placeholder="ZIP / Postal Code"
                        />
                      )}
                      {fetchingPin && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-[#D4CFC7] border-t-[#1F1D1B] rounded-full animate-spin" />
                      )}
                    </div>
                    {fetchingPin && (
                      <p className="mt-1 text-[11px] font-medium text-[#9A7953] flex items-center gap-1">
                        <Loader2 size={11} className="animate-spin" />
                        <span>Detecting city &amp; state...</span>
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="checkout-city" className="block text-xs font-semibold uppercase tracking-wider text-[#242424] mb-1">
                      City *
                    </label>
                    <input
                      id="checkout-city"
                      required
                      minLength={2}
                      autoComplete="address-level2"
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      className="fc-input px-3.5 py-2.5 text-sm"
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-state" className="block text-xs font-semibold uppercase tracking-wider text-[#242424] mb-1">
                      State *
                    </label>
                    <input
                      id="checkout-state"
                      required
                      minLength={2}
                      autoComplete="address-level1"
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      className="fc-input px-3.5 py-2.5 text-sm"
                      placeholder="State"
                    />
                  </div>
                </div>

                <div className="pt-5 border-t border-[#E8E6E1]">
                  <h2 className="font-serif text-2xl font-semibold mb-3 text-[#242424]">
                    Delivery Method
                  </h2>
                  <div className="space-y-3">
                    {formData.country === "India" ? (
                      <label className="flex items-center gap-4 p-4 border rounded-[8px] cursor-pointer transition-colors border-[#1F1D1B] bg-[#F7F6F3]">
                        <input type="radio" name="delivery" value="standard" checked={deliveryMethod === "standard"} onChange={() => setDeliveryMethod("standard")} className="w-4 h-4 accent-[#1F1D1B] cursor-pointer" />
                        <div className="flex flex-col">
                          <span className="font-semibold text-sm text-[#242424]">Free Express Pan-India Delivery</span>
                          <span className="text-xs text-[#5C5954]">2–5 business days with protective honeycomb packing &amp; tracking</span>
                        </div>
                      </label>
                    ) : (
                      <label className={`flex items-center gap-4 p-4 border rounded-[8px] cursor-pointer transition-colors ${deliveryMethod === "international" ? "border-[#1F1D1B] bg-[#F7F6F3]" : "border-[#E8E6E1] hover:border-[#1F1D1B]"}`}>
                        <input type="radio" name="delivery" value="international" checked={deliveryMethod === "international"} onChange={() => setDeliveryMethod("international")} className="w-4 h-4 accent-[#1F1D1B] cursor-pointer" />
                        <div className="flex flex-col">
                          <span className="font-semibold text-sm text-[#242424]">International Insured Delivery (+₹1,500)</span>
                          <span className="text-xs text-[#5C5954]">7–10 business days worldwide</span>
                        </div>
                      </label>
                    )}
                  </div>
                </div>

                <div className="pt-5 border-t border-[#E8E6E1]">
                  <h2 className="font-serif text-2xl font-semibold mb-3 text-[#242424]">
                    Payment Method
                  </h2>
                  <div className="flex items-center gap-4 p-4 border rounded-[8px] border-[#1F1D1B] bg-[#F7F6F3]">
                    <input type="radio" name="payment" value="prepaid" checked readOnly className="w-4 h-4 accent-[#1F1D1B]" />
                    <div className="flex flex-col">
                      <span className="font-semibold text-sm text-[#242424]">100% Secure In-Page Payment (Prepaid)</span>
                      <span className="text-xs text-[#5C5954]">
                        Pay right here without leaving Octopus Perfumes — UPI (GPay, PhonePe, Paytm), Cards, Wallets &amp; NetBanking via {GATEWAY_LABEL}.
                      </span>
                    </div>
                  </div>
                </div>

                {paymentNotice && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-[8px] bg-[#FFF5F5] border border-[#F2D0D0] flex items-start gap-2.5 text-xs text-[#802020]"
                  >
                    <AlertCircle size={16} className="text-[#B83232] shrink-0 mt-0.5" />
                    <div className="flex-1 leading-relaxed">
                      <p className="font-semibold text-[#B83232] mb-0.5">Payment not completed</p>
                      <p>{paymentNotice}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPaymentNotice(null)}
                      aria-label="Dismiss notice"
                      className="text-[#802020] hover:text-[#141210] p-0.5 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || paymentModalOpen || verifyingSuccess}
                  className="w-full btn-luxury-primary py-4 text-xs tracking-[0.16em] disabled:opacity-70 mt-4"
                >
                  {loading ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Preparing Secure Payment...</span>
                    </>
                  ) : paymentModalOpen ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Complete Payment in Modal...</span>
                    </>
                  ) : verifyingSuccess ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Confirming Your Order...</span>
                    </>
                  ) : (
                    <>
                      <Lock size={15} /> Pay ₹{finalTotal.toLocaleString("en-IN")} Securely
                    </>
                  )}
                </button>

                <p className="text-[11px] leading-relaxed text-[#5C5954] bg-[#FAF9F6] border border-[#E8E6E1] rounded-[8px] px-3.5 py-2.5 mt-3">
                  By making a purchase on <strong className="text-[#242424]">buyoctopusperfume.in</strong>, you agree to our{" "}
                  <Link href="/pages/terms-conditions" className="underline text-[#9A7953] font-semibold">Terms &amp; Conditions</Link>,{" "}
                  <Link href="/pages/shipping-policy" className="underline text-[#9A7953] font-semibold">Shipping Policy</Link> (some sourced/imported items may take up to 90 days), and{" "}
                  <Link href="/pages/returns-refund-policy" className="underline text-[#9A7953] font-semibold">Refund &amp; Exchange Policy</Link> (no refunds or general returns; exchanges apply only to damaged or faulty items, and no payment gateway or bank disputes are acceptable unless a faulty product is received).
                </p>
              </form>
            </div>
          </div>

          {/* Sticky Order Summary */}
          <div className="lg:col-span-5">
            <div className="bg-white p-8 border border-stone-200 sticky top-32">
              <h2 className="font-serif text-2xl mb-8 text-stone-900">Order Summary</h2>

              {/* Items List */}
              <ul className="space-y-6 mb-8 max-h-[400px] overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-stone-200">
                {(allDisplayItems as DisplayCheckoutItem[]).map((item) => (
                  <li key={item.cartItemId || `${item.id}-${item.variantId}`} className="flex gap-4">
                    <div className="relative w-20 h-20 bg-stone-50 shrink-0 border border-stone-100 rounded-md overflow-hidden">
                      <ShimmerImage src={item.image || "/logo.png"} fallbackSrc="/logo.png" alt={item.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 flex flex-col justify-center">
                      <p className="font-serif text-lg leading-tight text-stone-900 mb-0.5">{item.title}</p>
                      {!item.isFree && (
                        <p className="text-[10px] uppercase tracking-widest text-[#9A7953] font-semibold mb-1">Authentic Sealed Fragrance</p>
                      )}
                      {item.variantTitle && (
                        <p className="text-xs text-stone-500">{item.variantTitle}</p>
                      )}

                      {/* Personalization Details Summary */}
                      {(item.customName || item.customPhotoUrl || item.isGift) && (
                        <div className="mt-1 flex flex-col gap-0.5">
                          {item.customName && <p className="text-[10px] text-stone-500 uppercase tracking-widest">Engraving: {item.customName}</p>}
                          {item.customPhotoUrl && <p className="text-[10px] text-stone-500 uppercase tracking-widest">Photo Included</p>}
                          {item.isGift && !item.isFree && <p className="text-[10px] text-[#9A7953] font-bold uppercase tracking-widest">Premium Gift</p>}
                        </div>
                      )}

                      <div className="flex justify-between items-center mt-2">
                        {item.isFree ? (
                          <p className="text-sm font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-1">
                            FREE
                          </p>
                        ) : (
                          <p className="text-sm font-medium text-stone-700">₹{item.price}</p>
                        )}
                        <p className="text-xs text-stone-400 uppercase tracking-widest">Qty: {item.quantity}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Promo Code */}
              <div className="mb-8">
                <label className="block text-xs uppercase tracking-widest text-stone-500 mb-2 font-bold">Promo Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    disabled={promoApplied}
                    placeholder="Enter code"
                    className="w-full border border-stone-300 rounded-xl px-4 py-2.5 bg-white/80 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400 transition-all text-sm font-bold uppercase shadow-sm"
                  />
                  {!promoApplied ? (
                    <button
                      type="button"
                      disabled={promoValidating}
                      onClick={() => {
                        void validatePromoOnServer(promoCode);
                      }}
                      className="bg-[#222222] hover:bg-black text-white rounded-lg px-6 text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {promoValidating ? "Checking..." : "Apply"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPromoApplied(false);
                        setPromoCode("");
                        setPromoError("");
                        try {
                          window.localStorage.removeItem("octopus_pending_coupon");
                        } catch {
                          // ignore storage restrictions
                        }
                      }}
                      className="bg-[#FFF5F5] text-[#B83232] border border-[#E8C5C5] rounded-[6px] px-5 text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                {promoError && <p className="text-[#B83232] font-semibold text-xs mt-2">{promoError}</p>}
                {promoApplied && evaluatedPromo && (
                  evaluatedPromo.valid ? (
                    <p className="text-[#347A54] font-semibold text-xs mt-2 flex items-center gap-1.5 bg-[#F2F8F5] border border-[#CBE4D7] px-3 py-1.5 rounded-[6px] w-fit">
                      <CheckCircle2 size={14} className="text-[#347A54]" />
                      <span>{evaluatedPromo.label}</span>
                    </p>
                  ) : (
                    <p className="text-[#B83232] font-semibold text-xs mt-2">{evaluatedPromo.error}</p>
                  )
                )}
              </div>

              {/* Totals */}
              <div className="border-t border-[#E8E6E1] pt-6 space-y-3">
                <div className="flex justify-between text-sm text-[#5C5954]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">₹{baseTotal.toLocaleString("en-IN")}</span>
                </div>
                {cartAutoDiscount > 0 && (
                  <div className="flex justify-between text-sm font-semibold text-[#347A54]">
                    <span>Auto Bundle ({cartDiscountPercent}%)</span>
                    <span className="tabular-nums">−₹{cartAutoDiscount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                {promoApplied && (
                  <div className="flex justify-between text-sm font-semibold text-[#347A54]">
                    <span>Promo ({promoCode})</span>
                    <span className="tabular-nums">−₹{promoDiscountAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-[#5C5954]">
                  <span>Shipping</span>
                  <span className="font-medium text-[#242424]">
                    {deliveryFee > 0
                      ? `₹${deliveryFee.toLocaleString("en-IN")}`
                      : pricingSummary.promoFreeShipping
                      ? "Free Express (WELCOME10)"
                      : "Free Express"}
                  </span>
                </div>
                <div className="flex justify-between items-end pt-4 mt-2 border-t border-[#E8E6E1]">
                  <span className="font-serif text-2xl text-[#242424]">Total</span>
                  <span className="text-2xl font-bold text-[#242424] tabular-nums">₹{finalTotal.toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="mt-8 grid grid-cols-3 gap-3 border-t border-[#E8E6E1] pt-6 text-[#5C5954]">
                <div className="flex flex-col items-center gap-1.5 text-center">
                  <ShieldCheck size={18} className="text-[#347A54]" />
                  <span className="text-[10px] uppercase tracking-wider font-semibold">100% Genuine<br />Sealed</span>
                </div>
                <div className="flex flex-col items-center gap-1.5 text-center">
                  <Sparkles size={18} className="text-[#9A7953]" />
                  <span className="text-[10px] uppercase tracking-wider font-semibold">10ML Bonus<br />Decant Free</span>
                </div>
                <div className="flex flex-col items-center gap-1.5 text-center">
                  <CheckCircle2 size={18} className="text-[#242424]" />
                  <span className="text-[10px] uppercase tracking-wider font-semibold">Encrypted<br />{GATEWAY_LABEL} Gateway</span>
                </div>
              </div>

              {/* Support Contact */}
              <div className="mt-6 pt-4 border-t border-[#E8E6E1] text-center">
                <p className="text-[11.5px] text-[#777777]">
                  Need order assistance? Support:{" "}
                  <a href="mailto:support@buyoctopusperfume.in" className="font-semibold text-[#9A7953] hover:underline">
                    support@buyoctopusperfume.in
                  </a>
                </p>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Mobile Slide-Up Order Summary Drawer */}
      {mobileSummaryOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileSummaryOpen(false)}
          />

          {/* Drawer Sheet */}
          <div className="relative z-10 bg-white rounded-t-2xl max-h-[82vh] flex flex-col shadow-2xl border-t border-[#E8E6E1] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E6E1] bg-[#FAF9F6]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#141210] text-[#D4AF7A] flex items-center justify-center">
                  <ShoppingBag size={15} />
                </div>
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#242424] leading-tight">Order Summary</h3>
                  <p className="text-[11px] text-[#777777]">
                    {items.reduce((acc, i) => acc + i.quantity, 0)} {items.reduce((acc, i) => acc + i.quantity, 0) === 1 ? "bottle" : "bottles"} + 1 complimentary 10ML decant
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileSummaryOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close summary"
              >
                <X size={16} />
              </button>
            </div>

            {/* Items Scrollable List */}
            <div className="px-5 py-4 overflow-y-auto max-h-[42vh] divide-y divide-[#E8E6E1]">
              {(allDisplayItems as DisplayCheckoutItem[]).map((item) => (
                <div key={item.cartItemId || `${item.id}-${item.variantId}`} className="py-3 flex gap-3.5 first:pt-0 last:pb-0 items-center">
                  <div className="relative w-14 h-14 bg-stone-50 shrink-0 border border-stone-200 rounded-md overflow-hidden">
                    <ShimmerImage src={item.image || "/logo.png"} fallbackSrc="/logo.png" alt={item.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-sm font-semibold text-[#242424] truncate leading-tight">{item.title}</p>
                    {item.variantTitle && (
                      <p className="text-[11px] text-[#777777] truncate">{item.variantTitle}</p>
                    )}
                    <p className="text-[11px] text-stone-400 mt-0.5">Qty: {item.quantity}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {item.isFree ? (
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">FREE</span>
                    ) : (
                      <span className="text-sm font-bold text-[#242424] tabular-nums">₹{item.price.toLocaleString("en-IN")}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Price Breakdown Footer */}
            <div className="px-5 py-3.5 bg-[#FAF9F6] border-t border-[#E8E6E1] space-y-2 text-xs">
              <div className="flex justify-between text-[#5C5954]">
                <span>Subtotal</span>
                <span className="tabular-nums">₹{baseTotal.toLocaleString("en-IN")}</span>
              </div>
              {cartAutoDiscount > 0 && (
                <div className="flex justify-between font-semibold text-[#347A54]">
                  <span>Auto Bundle ({cartDiscountPercent}%)</span>
                  <span className="tabular-nums">−₹{cartAutoDiscount.toLocaleString("en-IN")}</span>
                </div>
              )}
              {promoApplied && (
                <div className="flex justify-between font-semibold text-[#347A54]">
                  <span>Promo Discount ({promoCode})</span>
                  <span className="tabular-nums">−₹{promoDiscountAmount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C5954]">
                <span>Shipping</span>
                <span className="font-semibold text-emerald-700">
                  {deliveryFee > 0
                    ? `₹${deliveryFee.toLocaleString("en-IN")}`
                    : pricingSummary.promoFreeShipping
                    ? "FREE (WELCOME10 Perk)"
                    : "FREE Express Pan-India"}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-[#E8E6E1] text-sm">
                <span className="font-serif text-base font-semibold text-[#242424]">Total Payable</span>
                <span className="text-base font-bold text-[#242424] tabular-nums">₹{finalTotal.toLocaleString("en-IN")}</span>
              </div>
            </div>

            {/* Quick Action in Drawer */}
            <div className="p-4 bg-white border-t border-[#E8E6E1] space-y-2">
              <button
                type="submit"
                form="checkout-form"
                onClick={() => setMobileSummaryOpen(false)}
                disabled={loading || paymentModalOpen || verifyingSuccess}
                className="w-full btn-luxury-primary py-3.5 text-xs tracking-[0.14em] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-65"
              >
                <Lock size={13} /> Continue to Pay ₹{finalTotal.toLocaleString("en-IN")}
              </button>
              <p className="text-center text-[10.5px] text-[#777777]">
                Concierge Support:{" "}
                <a href="mailto:support@buyoctopusperfume.in" className="text-[#9A7953] font-semibold hover:underline">
                  support@buyoctopusperfume.in
                </a>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E8E6E1] shadow-[0_-6px_25px_rgba(0,0,0,0.12)]">
        {/* Security / Perks micro-banner */}
        <div className="bg-[#141210] text-[#D4AF7A] px-4 py-1 text-[10px] font-semibold tracking-wider flex items-center justify-between uppercase">
          <span className="flex items-center gap-1.5 text-stone-200">
            <Lock size={10} className="text-[#D4AF7A]" /> 100% Encrypted Checkout
          </span>
          <span className="text-emerald-400 font-bold flex items-center gap-1">
            <Sparkles size={10} /> Free 7ML Tester Included
          </span>
        </div>

        <div className="px-4 py-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
          {/* Left: Total & Details Toggle */}
          <button
            type="button"
            onClick={() => setMobileSummaryOpen(!mobileSummaryOpen)}
            className="text-left flex flex-col justify-center min-w-0 group cursor-pointer"
            aria-label="Toggle order summary"
          >
            <div className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#9A7953]">
              <span>Total</span>
              {mobileSummaryOpen ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
              {totalDiscount > 0 && (
                <span className="text-[9.5px] bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.2 rounded border border-emerald-200">
                  Save ₹{totalDiscount.toLocaleString("en-IN")}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-[#242424] tabular-nums leading-tight">
                ₹{finalTotal.toLocaleString("en-IN")}
              </span>
              <span className="text-[11px] text-[#777777] underline decoration-stone-300 group-hover:text-stone-900 transition-colors">
                View items
              </span>
            </div>
          </button>

          {/* Right: Primary Pay CTA */}
          <button
            type="submit"
            form="checkout-form"
            disabled={loading || paymentModalOpen || verifyingSuccess}
            className="btn-luxury-primary px-5 py-3 text-xs tracking-[0.12em] shrink-0 disabled:opacity-50 flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            {loading || paymentModalOpen || verifyingSuccess ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {verifyingSuccess ? "Confirming..." : paymentModalOpen ? "Pay in Modal..." : "Processing..."}
              </span>
            ) : (
              <>
                <Lock size={13} />
                Pay ₹{finalTotal.toLocaleString("en-IN")}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive PayU Gateway / Order Verification Progress Overlay */}
      {(loading || verifyingSuccess) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[100] bg-[#141210]/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[#E8E6E1] rounded-[14px] shadow-2xl overflow-hidden">
            <div className="bg-[#141210] px-6 py-5 border-b-2 border-[#9A7953] flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D4AF7A]">
                  256-Bit Encrypted Checkout
                </p>
                <h3 className="font-serif text-xl font-semibold text-white mt-0.5">
                  {verifyingSuccess ? "Confirming Your Payment" : "Preparing Secure Payment"}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                <Loader2 size={20} className="text-[#D4AF7A] animate-spin" />
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* Step Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-[#242424]">
                  <span>
                    {verifyingSuccess
                      ? "Payment approved! Generating your order receipt..."
                      : checkoutStage === 1
                      ? "Securing your order..."
                      : checkoutStage === 2
                      ? `Generating encrypted ${GATEWAY_LABEL} session...`
                      : "Opening in-page payment window..."}
                  </span>
                  <span className="text-[#9A7953] tabular-nums">
                    {verifyingSuccess
                      ? "100%"
                      : checkoutStage === 1
                      ? "35%"
                      : checkoutStage === 2
                      ? "70%"
                      : "95%"}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#E8E6E1] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#9A7953] to-[#D4AF7A] transition-all duration-500 ease-out rounded-full"
                    style={{
                      width: verifyingSuccess
                        ? "100%"
                        : checkoutStage === 1
                        ? "35%"
                        : checkoutStage === 2
                        ? "70%"
                        : "95%",
                    }}
                  />
                </div>
              </div>

              <ul className="space-y-2.5 text-xs">
                {[
                  { id: 1, label: `Reserving bottle & complimentary ${COMPLIMENTARY_GIFT.shortTitle}` },
                  { id: 2, label: `Creating verified ${GATEWAY_LABEL} UPI / Card session` },
                  { id: 3, label: verifyingSuccess ? "Payment confirmed — loading order summary" : `Opening ${GATEWAY_LABEL} in-page checkout` },
                ].map((step) => {
                  const done = verifyingSuccess || checkoutStage > step.id;
                  const active = !verifyingSuccess && checkoutStage === step.id;
                  return (
                    <li
                      key={step.id}
                      className={`flex items-center gap-2.5 ${
                        done
                          ? "text-[#347A54] font-semibold"
                          : active
                          ? "text-[#141210] font-semibold"
                          : "text-[#96928B]"
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 size={15} className="text-[#347A54] shrink-0" />
                      ) : active ? (
                        <Loader2 size={15} className="text-[#9A7953] animate-spin shrink-0" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full border border-[#D4CFC7] inline-block shrink-0" />
                      )}
                      <span>{step.label}</span>
                    </li>
                  );
                })}
              </ul>

              <p className="text-[11px] text-[#777777] text-center pt-2 border-t border-[#E8E6E1]">
                Please do not close or refresh this tab.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
