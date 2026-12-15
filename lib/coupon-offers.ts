export interface CouponTierOffer {
  code: string;
  discountAmount: number;
  minOrder: number;
  finalPrice: number;
  label: string;
}

export interface StoreCouponRule {
  code: string;
  discountAmount: number;
  minSubtotal: number;
  label: string;
}

export const STORE_COUPON_RULES: Record<string, StoreCouponRule> = {
  // Tiered promotional codes shown on product pages
  SAVE1000: {
    code: "SAVE1000",
    discountAmount: 1000,
    minSubtotal: 10000,
    label: "₹1,000 Luxury Perfume Voucher Applied!",
  },
  SAVE500: {
    code: "SAVE500",
    discountAmount: 500,
    minSubtotal: 5000,
    label: "₹500 Instant Savings Applied!",
  },
  SAVE250: {
    code: "SAVE250",
    discountAmount: 250,
    minSubtotal: 2500,
    label: "₹250 Instant Savings Applied!",
  },
  SAVE100: {
    code: "SAVE100",
    discountAmount: 100,
    minSubtotal: 750,
    label: "₹100 Instant Savings Applied!",
  },
  SAVE50: {
    code: "SAVE50",
    discountAmount: 50,
    minSubtotal: 250,
    label: "₹50 Instant Savings Applied!",
  },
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

export function getBestProductCoupon(unitPrice: number): CouponTierOffer | null {
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) return null;

  if (unitPrice >= 10000) {
    return {
      code: "SAVE1000",
      discountAmount: 1000,
      minOrder: 10000,
      finalPrice: unitPrice - 1000,
      label: "Extra ₹1,000 Off",
    };
  }
  if (unitPrice >= 5000) {
    return {
      code: "SAVE500",
      discountAmount: 500,
      minOrder: 5000,
      finalPrice: unitPrice - 500,
      label: "Extra ₹500 Off",
    };
  }
  if (unitPrice >= 2500) {
    return {
      code: "SAVE250",
      discountAmount: 250,
      minOrder: 2500,
      finalPrice: unitPrice - 250,
      label: "Extra ₹250 Off",
    };
  }
  if (unitPrice >= 750) {
    return {
      code: "SAVE100",
      discountAmount: 100,
      minOrder: 750,
      finalPrice: unitPrice - 100,
      label: "Extra ₹100 Off",
    };
  }
  if (unitPrice >= 250) {
    return {
      code: "SAVE50",
      discountAmount: 50,
      minOrder: 250,
      finalPrice: unitPrice - 50,
      label: "Extra ₹50 Off",
    };
  }
  return null;
}

export function evaluateCheckoutPromo(
  rawCode: string,
  subtotal: number
): { valid: boolean; code: string; discountAmount: number; label: string; error: string } {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      code: "",
      discountAmount: 0,
      label: "",
      error: "Please enter a promo code.",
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
        label: "",
        error: `Minimum order of ₹${rule.minSubtotal.toLocaleString("en-IN")} required for ${code}. Add ₹${shortfall} more to unlock ₹${rule.discountAmount.toLocaleString("en-IN")} OFF.`,
      };
    }
    return {
      valid: true,
      code,
      discountAmount: Math.min(rule.discountAmount, subtotal),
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
        label: "",
        error: `Minimum order of ₹5,000 required for ${code}. Add ₹${shortfall} more to unlock 5% OFF.`,
      };
    }
    return {
      valid: true,
      code,
      discountAmount: Math.floor(subtotal * 0.05),
      label: "5% OFF Promo Applied!",
      error: "",
    };
  }

  return {
    valid: false,
    code,
    discountAmount: 0,
    label: "",
    error: "Invalid or expired coupon. Please check the code and try again.",
  };
}
