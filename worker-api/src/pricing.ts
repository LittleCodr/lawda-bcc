import priceIndexRaw from "./data/price-index.json" with { type: "json" };
import { fsGetDoc, fsRunQuery, fsSetMerge } from "./firestore";

const PRICE_INDEX = priceIndexRaw as Record<string, number>;

export const WELCOME_OFFER_CODE = "WELCOME5";
/** No order gets more than 5% off, however many offers it qualifies for. */
export const MAX_DISCOUNT_RATE = 0.05;
export const WELCOME_DISCOUNT_RATE = MAX_DISCOUNT_RATE;
export const maxDiscount = (subtotal: number) => Math.floor(Math.max(0, subtotal) * MAX_DISCOUNT_RATE);
export const INTERNATIONAL_SHIPPING_FEE = 1500;
export const COMPLIMENTARY_GIFT_ID = "naseem-aqua-10ml-decant";

export interface StoreCouponRule {
  code: string;
  discountAmount: number;
  minSubtotal: number;
}

export const STORE_COUPON_RULES: Record<string, StoreCouponRule> = {
  TF1000: { code: "TF1000", discountAmount: 1000, minSubtotal: 10000 },
  VISHWAJEET1000: { code: "VISHWAJEET1000", discountAmount: 1000, minSubtotal: 10000 },
  OUDWOOD1000: { code: "OUDWOOD1000", discountAmount: 1000, minSubtotal: 10000 },
  LUXURY1000: { code: "LUXURY1000", discountAmount: 1000, minSubtotal: 10000 },
  SORRY500: { code: "SORRY500", discountAmount: 500, minSubtotal: 0 },
  APOLOGY500: { code: "APOLOGY500", discountAmount: 500, minSubtotal: 0 },
  GOODWILL500: { code: "GOODWILL500", discountAmount: 500, minSubtotal: 0 },
  VIP500: { code: "VIP500", discountAmount: 500, minSubtotal: 0 },
  PATRON500: { code: "PATRON500", discountAmount: 500, minSubtotal: 0 },
  GARVIT250: { code: "GARVIT250", discountAmount: 250, minSubtotal: 0 },
  SECRET250: { code: "SECRET250", discountAmount: 250, minSubtotal: 0 },
  VIP250: { code: "VIP250", discountAmount: 250, minSubtotal: 0 },
  HAWAS250: { code: "HAWAS250", discountAmount: 250, minSubtotal: 0 },
  PORTBLAIR250: { code: "PORTBLAIR250", discountAmount: 250, minSubtotal: 0 },
  VENOM250: { code: "VENOM250", discountAmount: 250, minSubtotal: 0 },
  DELHI250: { code: "DELHI250", discountAmount: 250, minSubtotal: 0 },
  LION250: { code: "LION250", discountAmount: 250, minSubtotal: 0 },
  RAYHAAN250: { code: "RAYHAAN250", discountAmount: 250, minSubtotal: 0 },
  KHRISH250: { code: "KHRISH250", discountAmount: 250, minSubtotal: 0 },
  MUSAMAM250: { code: "MUSAMAM250", discountAmount: 250, minSubtotal: 0 },
  YASEEN250: { code: "YASEEN250", discountAmount: 250, minSubtotal: 0 },
  BINSHAIKH250: { code: "BINSHAIKH250", discountAmount: 250, minSubtotal: 0 },
  AHMED250: { code: "AHMED250", discountAmount: 250, minSubtotal: 0 },
};

export interface RawCartItemInput {
  id?: string | number;
  variantId?: string | number;
  quantity?: number;
  isFree?: boolean;
  title?: string;
}

export interface VerifiedLineItem {
  id: string;
  variantId?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  isFree: boolean;
}

export interface PromoEvaluationResult {
  valid: boolean;
  code: string;
  discountAmount: number;
  freeShipping: boolean;
  firstOrderOnly: boolean;
  label: string;
  error: string;
}

export interface ServerOrderPricingResult {
  ok: boolean;
  error?: string;
  promoError?: string;
  verifiedItems: VerifiedLineItem[];
  subtotal: number;
  totalItems: number;
  autoDiscountPercent: number;
  autoDiscountAmount: number;
  promoCode: string;
  promoDiscountAmount: number;
  promoLabel: string;
  promoFreeShipping: boolean;
  totalDiscount: number;
  shippingFee: number;
  finalTotal: number;
}

export async function sha256HexPrefix(input: string, len = 32): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, len);
}

export function normalizeEmail(raw: unknown): string {
  return String(raw || "").trim().toLowerCase();
}

export function isValidEmailSyntax(email: string): boolean {
  if (!email || email.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/** The code was called WELCOME10 until December 2026, and people still have that name in their inbox. */
const currentCode = (code: string) => (code === "WELCOME10" ? WELCOME_OFFER_CODE : code);

export function normalizePromoCodeInput(rawCode: unknown, extraPromoCodes?: unknown): {
  code: string;
  hasMultipleCodes: boolean;
} {
  if (Array.isArray(extraPromoCodes) && extraPromoCodes.filter((c) => String(c || "").trim()).length > 1) {
    return {
      code: String(extraPromoCodes[0] || "").trim().toUpperCase(),
      hasMultipleCodes: true,
    };
  }
  const trimmed = String(rawCode || "").trim().toUpperCase();
  if (!trimmed) return { code: "", hasMultipleCodes: false };
  const parts = trimmed.split(/[\s,;+|]+/).filter(Boolean);
  if (parts.length > 1) {
    return { code: currentCode(parts[0]), hasMultipleCodes: true };
  }
  return { code: currentCode(parts[0] || trimmed), hasMultipleCodes: false };
}

export function resolveCatalogUnitPrice(id: string | number, variantId?: string | number): number | null {
  const pid = String(id || "").trim();
  if (!pid) return null;
  if (variantId !== undefined && variantId !== null && String(variantId).trim()) {
    const vid = String(variantId).trim();
    const variantPrice = PRICE_INDEX[`${pid}:${vid}`];
    if (typeof variantPrice === "number" && variantPrice > 0) return variantPrice;
  }
  const basePrice = PRICE_INDEX[pid];
  if (typeof basePrice === "number" && basePrice > 0) return basePrice;
  const slugPrice = PRICE_INDEX[pid.toLowerCase()];
  if (typeof slugPrice === "number" && slugPrice > 0) return slugPrice;
  return null;
}

export function evaluateCheckoutPromoServer(
  rawCode: string,
  subtotal: number,
  options?: { isFirstOrderEligible?: boolean; extraPromoCodes?: unknown }
): PromoEvaluationResult {
  const { code, hasMultipleCodes } = normalizePromoCodeInput(rawCode, options?.extraPromoCodes);
  if (!code) {
    return {
      valid: false,
      code: "",
      discountAmount: 0,
      freeShipping: false,
      firstOrderOnly: false,
      label: "",
      error: "Please enter a promo code.",
    };
  }

  if (hasMultipleCodes) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      freeShipping: false,
      firstOrderOnly: false,
      label: "",
      error: "Only one promo code can be applied per order.",
    };
  }

  if (code === WELCOME_OFFER_CODE) {
    if (options?.isFirstOrderEligible === false) {
      return {
        valid: false,
        code,
        discountAmount: 0,
        freeShipping: false,
        firstOrderOnly: true,
        label: "",
        error: "WELCOME5 is reserved exclusively for first-time orders.",
      };
    }
    return {
      valid: true,
      code,
      discountAmount: Math.floor(Math.max(0, subtotal) * WELCOME_DISCOUNT_RATE),
      freeShipping: true,
      firstOrderOnly: true,
      label: "5% off your first order and free shipping applied",
      error: "",
    };
  }

  const rule = STORE_COUPON_RULES[code];
  if (rule) {
    if (subtotal < rule.minSubtotal) {
      const shortfall = (rule.minSubtotal - subtotal).toLocaleString("en-IN");
      return {
        valid: false,
        code,
        discountAmount: 0,
        freeShipping: false,
        firstOrderOnly: false,
        label: "",
        error: `Minimum order of ₹${rule.minSubtotal.toLocaleString("en-IN")} required for ${code}. Add ₹${shortfall} more to use it.`,
      };
    }
    const discountAmount = Math.min(rule.discountAmount, maxDiscount(subtotal));
    return {
      valid: true,
      code,
      discountAmount,
      freeShipping: false,
      firstOrderOnly: false,
      label: `₹${discountAmount.toLocaleString("en-IN")} off applied`,
      error: "",
    };
  }

  if (code === "OCTOPUS5" || code === "LUXURY5") {
    if (subtotal < 5000) {
      const shortfall = (5000 - subtotal).toLocaleString("en-IN");
      return {
        valid: false,
        code,
        discountAmount: 0,
        freeShipping: false,
        firstOrderOnly: false,
        label: "",
        error: `Minimum order of ₹5,000 required for ${code}. Add ₹${shortfall} more to unlock 5% OFF.`,
      };
    }
    return {
      valid: true,
      code,
      discountAmount: Math.floor(Math.max(0, subtotal) * 0.05),
      freeShipping: false,
      firstOrderOnly: false,
      label: "5% OFF Promo Applied!",
      error: "",
    };
  }

  return {
    valid: false,
    code,
    discountAmount: 0,
    freeShipping: false,
    firstOrderOnly: false,
    label: "",
    error: "Invalid or expired coupon. Please check the code and try again.",
  };
}

function isOrderRecordPaidOrCompleted(data: Record<string, unknown>): boolean {
  const status = String(data.status || "").trim().toLowerCase();
  if (
    status === "paid" ||
    status === "processing" ||
    status === "shipped" ||
    status === "delivered" ||
    status === "completed"
  ) {
    return true;
  }
  const paidAmt = Number(data.amountPaid || 0);
  return Number.isFinite(paidAmt) && paidAmt > 0 && status !== "failed" && status !== "cancelled";
}

export async function checkFirstOrderEligibility(params: {
  email?: string;
  phone?: string;
  userId?: string;
}): Promise<{ eligible: boolean; reason: "eligible" | "already_redeemed" | "already_ordered" }> {
  const email = normalizeEmail(params.email);
  const phone = String(params.phone || "").replace(/\D/g, "").slice(-10);
  const userId = String(params.userId || "").trim();

  if (email && isValidEmailSyntax(email)) {
    const emailHash = await sha256HexPrefix(email);
    try {
      const redSnap = await fsGetDoc(`welcome_redemptions/${emailHash}`);
      if (redSnap.exists && redSnap.data.redeemed === true) {
        return { eligible: false, reason: "already_redeemed" };
      }
    } catch {
      // Fallback to orders query
    }

    try {
      const emailOrders = await fsRunQuery("", {
        from: [{ collectionId: "orders" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "shippingDetails.email" },
            op: "EQUAL",
            value: { stringValue: email },
          },
        },
        limit: 10,
      });
      if (emailOrders.some((row) => isOrderRecordPaidOrCompleted(row.data))) {
        return { eligible: false, reason: "already_ordered" };
      }
    } catch {
      // Continue checking remaining identifiers
    }
  }

  if (phone && phone.length === 10 && phone !== "9999999999") {
    try {
      const phoneOrders = await fsRunQuery("", {
        from: [{ collectionId: "orders" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "shippingDetails.phone" },
            op: "EQUAL",
            value: { stringValue: phone },
          },
        },
        limit: 10,
      });
      if (phoneOrders.some((row) => isOrderRecordPaidOrCompleted(row.data))) {
        return { eligible: false, reason: "already_ordered" };
      }
    } catch {
      // Ignore query failure
    }
  }

  if (userId && !userId.startsWith("guest_")) {
    try {
      const uidOrders = await fsRunQuery("", {
        from: [{ collectionId: "orders" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "userId" },
            op: "EQUAL",
            value: { stringValue: userId },
          },
        },
        limit: 10,
      });
      if (uidOrders.some((row) => isOrderRecordPaidOrCompleted(row.data))) {
        return { eligible: false, reason: "already_ordered" };
      }
    } catch {
      // Ignore query failure
    }
  }

  return { eligible: true, reason: "eligible" };
}

export async function markWelcomeCodeRedeemed(params: {
  email?: string;
  promoCode?: string | null;
  orderId?: string;
}): Promise<void> {
  if (normalizePromoCodeInput(params.promoCode).code !== WELCOME_OFFER_CODE) return;
  const email = normalizeEmail(params.email);
  if (!isValidEmailSyntax(email)) return;
  const emailHash = await sha256HexPrefix(email);
  await fsSetMerge(`welcome_redemptions/${emailHash}`, {
    email,
    code: WELCOME_OFFER_CODE,
    redeemed: true,
    orderId: params.orderId || "",
    redeemedAt: new Date().toISOString(),
  }).catch(() => {});
}

export async function computeVerifiedServerPricing(params: {
  items: RawCartItemInput[];
  promoCode?: string | null;
  promoCodes?: unknown;
  deliveryMethod?: string | null;
  email?: string;
  phone?: string;
  userId?: string;
}): Promise<ServerOrderPricingResult> {
  const rawItems = Array.isArray(params.items) ? params.items : [];
  if (rawItems.length === 0) {
    return {
      ok: false,
      error: "Cart cannot be empty.",
      verifiedItems: [],
      subtotal: 0,
      totalItems: 0,
      autoDiscountPercent: 0,
      autoDiscountAmount: 0,
      promoCode: "",
      promoDiscountAmount: 0,
      promoLabel: "",
      promoFreeShipping: false,
      totalDiscount: 0,
      shippingFee: 0,
      finalTotal: 0,
    };
  }

  const verifiedItems: VerifiedLineItem[] = [];
  let subtotal = 0;
  let paidItemCount = 0;

  for (const item of rawItems) {
    const id = String(item?.id || "").trim();
    const isFreeItem = Boolean(item?.isFree) || id === COMPLIMENTARY_GIFT_ID;
    const quantity = Math.floor(Number(item?.quantity || 0));

    if (!id || !Number.isFinite(quantity) || quantity <= 0 || quantity > 50) {
      return {
        ok: false,
        error: "Invalid item quantity in bag.",
        verifiedItems: [],
        subtotal: 0,
        totalItems: 0,
        autoDiscountPercent: 0,
        autoDiscountAmount: 0,
        promoCode: "",
        promoDiscountAmount: 0,
        promoLabel: "",
        promoFreeShipping: false,
        totalDiscount: 0,
        shippingFee: 0,
        finalTotal: 0,
      };
    }

    if (isFreeItem) {
      verifiedItems.push({
        id,
        variantId: item?.variantId ? String(item.variantId) : undefined,
        quantity,
        unitPrice: 0,
        lineTotal: 0,
        isFree: true,
      });
      continue;
    }

    const catalogPrice = resolveCatalogUnitPrice(id, item?.variantId);
    if (catalogPrice === null || catalogPrice <= 0) {
      return {
        ok: false,
        error: `Could not verify price for product ${id}. Please refresh your bag and try again.`,
        verifiedItems: [],
        subtotal: 0,
        totalItems: 0,
        autoDiscountPercent: 0,
        autoDiscountAmount: 0,
        promoCode: "",
        promoDiscountAmount: 0,
        promoLabel: "",
        promoFreeShipping: false,
        totalDiscount: 0,
        shippingFee: 0,
        finalTotal: 0,
      };
    }

    const lineTotal = catalogPrice * quantity;
    subtotal += lineTotal;
    paidItemCount += quantity;
    verifiedItems.push({
      id,
      variantId: item?.variantId ? String(item.variantId) : undefined,
      quantity,
      unitPrice: catalogPrice,
      lineTotal,
      isFree: false,
    });
  }

  if (paidItemCount <= 0 || subtotal <= 0) {
    return {
      ok: false,
      error: "At least one paid item is required to checkout.",
      verifiedItems,
      subtotal: 0,
      totalItems: 0,
      autoDiscountPercent: 0,
      autoDiscountAmount: 0,
      promoCode: "",
      promoDiscountAmount: 0,
      promoLabel: "",
      promoFreeShipping: false,
      totalDiscount: 0,
      shippingFee: 0,
      finalTotal: 0,
    };
  }

  const autoDiscountPercent = paidItemCount >= 3 ? 5 : paidItemCount === 2 ? 3 : 0;
  const autoDiscountAmount = Math.floor(subtotal * (autoDiscountPercent / 100));

  const trimmedCode = String(params.promoCode || "").trim();
  const normalizedInput = normalizePromoCodeInput(trimmedCode, params.promoCodes);

  let isFirstOrderEligible = true;
  if (normalizedInput.code === WELCOME_OFFER_CODE) {
    const elig = await checkFirstOrderEligibility({
      email: params.email,
      phone: params.phone,
      userId: params.userId,
    });
    isFirstOrderEligible = elig.eligible;
  }

  let promoEval: PromoEvaluationResult | null = null;
  if (trimmedCode || (Array.isArray(params.promoCodes) && params.promoCodes.length > 0)) {
    promoEval = evaluateCheckoutPromoServer(trimmedCode, subtotal, {
      isFirstOrderEligible,
      extraPromoCodes: params.promoCodes,
    });
    if (!promoEval.valid) {
      return {
        ok: false,
        error: promoEval.error,
        promoError: promoEval.error,
        verifiedItems,
        subtotal,
        totalItems: paidItemCount,
        autoDiscountPercent,
        autoDiscountAmount,
        promoCode: promoEval.code,
        promoDiscountAmount: 0,
        promoLabel: "",
        promoFreeShipping: false,
        totalDiscount: autoDiscountAmount,
        shippingFee: params.deliveryMethod === "international" ? INTERNATIONAL_SHIPPING_FEE : 0,
        finalTotal: Math.max(
          0,
          subtotal -
            autoDiscountAmount +
            (params.deliveryMethod === "international" ? INTERNATIONAL_SHIPPING_FEE : 0)
        ),
      };
    }
  }

  // The bundle saving counts towards the 5% limit, so a code only tops it up
  const promoDiscountAmount = promoEval?.valid
    ? Math.min(promoEval.discountAmount, maxDiscount(subtotal) - autoDiscountAmount)
    : 0;
  const promoFreeShipping = Boolean(promoEval?.valid && promoEval.freeShipping);
  const totalDiscount = Math.min(subtotal, autoDiscountAmount + promoDiscountAmount);
  const isInternational = params.deliveryMethod === "international";
  const shippingFee = isInternational && !promoFreeShipping ? INTERNATIONAL_SHIPPING_FEE : 0;
  const finalTotal = Math.max(0, subtotal - totalDiscount + shippingFee);

  return {
    ok: true,
    verifiedItems,
    subtotal,
    totalItems: paidItemCount,
    autoDiscountPercent,
    autoDiscountAmount,
    promoCode: promoEval?.valid ? promoEval.code : "",
    promoDiscountAmount,
    promoLabel: promoEval?.valid ? promoEval.label : "",
    promoFreeShipping,
    totalDiscount,
    shippingFee,
    finalTotal,
  };
}
