export interface CouponTierOffer {
  code: string;
  discountAmount: number;
  discountPercent: number;
  minOrder: number;
  eligibleNow: boolean;
  finalPrice: number;
  label: string;
}

export interface StoreCouponRule {
  code: string;
  discountAmount: number;
  minSubtotal: number;
  label: string;
}

export interface PricingLineItem {
  id: string;
  variantId?: string;
  quantity: number;
  price?: number;
  isFree?: boolean;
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

export interface OrderPricingSummary {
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

export const WELCOME_OFFER_CODE = "WELCOME10";
export const WELCOME_DISCOUNT_RATE = 0.1;
export const INTERNATIONAL_SHIPPING_FEE = 1500;
export const COMPLIMENTARY_GIFT_ID = "naseem-aqua-10ml-decant";

export const STORE_COUPON_RULES: Record<string, StoreCouponRule> = {
  // Legacy ₹1,000 vouchers (₹10,000+)
  TF1000: { code: "TF1000", discountAmount: 1000, minSubtotal: 10000, label: "₹1,000 Luxury Bottle Discount Applied!" },
  VISHWAJEET1000: { code: "VISHWAJEET1000", discountAmount: 1000, minSubtotal: 10000, label: "₹1,000 Luxury Bottle Discount Applied!" },
  OUDWOOD1000: { code: "OUDWOOD1000", discountAmount: 1000, minSubtotal: 10000, label: "₹1,000 Luxury Bottle Discount Applied!" },
  LUXURY1000: { code: "LUXURY1000", discountAmount: 1000, minSubtotal: 10000, label: "₹1,000 Luxury Bottle Discount Applied!" },
  // Legacy ₹500 goodwill vouchers
  SORRY500: { code: "SORRY500", discountAmount: 500, minSubtotal: 0, label: "₹500 Patron Discount Applied!" },
  APOLOGY500: { code: "APOLOGY500", discountAmount: 500, minSubtotal: 0, label: "₹500 Patron Discount Applied!" },
  GOODWILL500: { code: "GOODWILL500", discountAmount: 500, minSubtotal: 0, label: "₹500 Patron Discount Applied!" },
  VIP500: { code: "VIP500", discountAmount: 500, minSubtotal: 0, label: "₹500 VIP Discount Applied!" },
  PATRON500: { code: "PATRON500", discountAmount: 500, minSubtotal: 0, label: "₹500 Patron Discount Applied!" },
  // Legacy ₹250 VIP vouchers
  GARVIT250: { code: "GARVIT250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  SECRET250: { code: "SECRET250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  VIP250: { code: "VIP250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  HAWAS250: { code: "HAWAS250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  PORTBLAIR250: { code: "PORTBLAIR250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  VENOM250: { code: "VENOM250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  DELHI250: { code: "DELHI250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  LION250: { code: "LION250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  RAYHAAN250: { code: "RAYHAAN250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  KHRISH250: { code: "KHRISH250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  MUSAMAM250: { code: "MUSAMAM250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  YASEEN250: { code: "YASEEN250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  BINSHAIKH250: { code: "BINSHAIKH250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
  AHMED250: { code: "AHMED250", discountAmount: 250, minSubtotal: 0, label: "₹250 Secret VIP Discount Applied!" },
};

export function normalizePromoCodeInput(rawCode: string): {
  code: string;
  hasMultipleCodes: boolean;
} {
  const trimmed = String(rawCode || "").trim().toUpperCase();
  if (!trimmed) return { code: "", hasMultipleCodes: false };
  const parts = trimmed.split(/[\s,;+|]+/).filter(Boolean);
  if (parts.length > 1) {
    return { code: parts[0], hasMultipleCodes: true };
  }
  return { code: parts[0] || trimmed, hasMultipleCodes: false };
}

export function getBestProductCoupon(unitPrice: number): CouponTierOffer | null {
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) return null;

  const eligibleNow = unitPrice >= 5000;
  const discountAmount = eligibleNow ? Math.floor(unitPrice * 0.05) : 0;

  return {
    code: "OCTOPUS5",
    discountAmount,
    discountPercent: 5,
    minOrder: 5000,
    eligibleNow,
    finalPrice: eligibleNow ? unitPrice - discountAmount : unitPrice,
    label: eligibleNow
      ? `Extra ₹${discountAmount.toLocaleString("en-IN")} Off`
      : "Extra 5% Off",
  };
}

export function evaluateCheckoutPromo(
  rawCode: string,
  subtotal: number,
  options?: { isFirstOrderEligible?: boolean }
): PromoEvaluationResult {
  const { code, hasMultipleCodes } = normalizePromoCodeInput(rawCode);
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
        error: "WELCOME10 is reserved exclusively for first-time orders.",
      };
    }
    return {
      valid: true,
      code,
      discountAmount: Math.floor(Math.max(0, subtotal) * WELCOME_DISCOUNT_RATE),
      freeShipping: true,
      firstOrderOnly: true,
      label: "10% OFF First Order + Free Shipping Applied!",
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
        error: `Minimum order of ₹${rule.minSubtotal.toLocaleString("en-IN")} required for ${code}. Add ₹${shortfall} more to unlock ₹${rule.discountAmount.toLocaleString("en-IN")} OFF.`,
      };
    }
    return {
      valid: true,
      code,
      discountAmount: Math.min(rule.discountAmount, Math.max(0, subtotal)),
      freeShipping: false,
      firstOrderOnly: false,
      label: rule.label,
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

export function computeOrderPricing(params: {
  subtotal: number;
  paidItemCount: number;
  promoCode?: string | null;
  deliveryMethod?: string | null;
  isFirstOrderEligible?: boolean;
}): OrderPricingSummary {
  const subtotal = Math.max(0, Math.round(params.subtotal || 0));
  const totalItems = Math.max(0, Math.floor(params.paidItemCount || 0));
  const autoDiscountPercent = totalItems >= 3 ? 5 : totalItems === 2 ? 3 : 0;
  const autoDiscountAmount = Math.floor(subtotal * (autoDiscountPercent / 100));

  const trimmedCode = String(params.promoCode || "").trim();
  const promoEval = trimmedCode
    ? evaluateCheckoutPromo(trimmedCode, subtotal, {
        isFirstOrderEligible: params.isFirstOrderEligible,
      })
    : null;

  const promoDiscountAmount = promoEval?.valid ? promoEval.discountAmount : 0;
  const promoFreeShipping = Boolean(promoEval?.valid && promoEval.freeShipping);
  const totalDiscount = Math.min(subtotal, autoDiscountAmount + promoDiscountAmount);

  const isInternational = params.deliveryMethod === "international";
  const shippingFee = isInternational && !promoFreeShipping ? INTERNATIONAL_SHIPPING_FEE : 0;
  const finalTotal = Math.max(0, subtotal - totalDiscount + shippingFee);

  return {
    subtotal,
    totalItems,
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
