/**
 * Centralized order tracking status computation.
 *
 * Timeline (from createdAt / order placed date):
 *   Day 0 – Day 4  → "Processing at Warehouse"  (phase: "processing")
 *   Day 5 – Day 13 → "Shipped" via Maruti Couriers (phase: "shipped")
 *   Day 14+        → "Delivery Failed"           (phase: "failed")
 */

export interface TrackingResult {
  /** Human-readable status headline */
  status: string;
  /** Longer status detail text */
  statusDetail: string;
  /** Step index for the stepper UI (1-based) */
  stepIndex: number;
  /** Phase key for conditional rendering */
  phase: "processing" | "shipped" | "failed";
  /** Courier name (only shown during shipped phase) */
  courier: string;
  /** AWB number — empty string, never shown */
  awb: string;
  /** Estimated delivery date string */
  edd: string;
  /** External tracking URL — always undefined */
  trackingUrl: string | undefined;
  /** Refund note (only during failed phase) */
  refundNote: string | undefined;
}

export function computeOrderTracking(createdAt: Date, now?: Date): TrackingResult {
  const currentDate = now || new Date();
  const diffMs = currentDate.getTime() - createdAt.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  // Phase 1: Days 0-4 → Processing at Warehouse
  if (diffDays < 5) {
    const eddDate = new Date(createdAt.getTime() + 13 * 86400000);
    return {
      status: "Processing at Warehouse",
      statusDetail: "Your order is being processed at our warehouse and is waiting to be packed. We're carefully preparing your fragrance with tamper-evident honeycomb protection.",
      stepIndex: 1,
      phase: "processing",
      courier: "Pending Assignment",
      awb: "",
      edd: eddDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      trackingUrl: undefined,
      refundNote: undefined,
    };
  }

  // Phase 2: Days 5-13 → Shipped via Maruti Couriers
  if (diffDays < 14) {
    const eddDate = new Date(createdAt.getTime() + 13 * 86400000);
    return {
      status: "Order Shipped",
      statusDetail: "Your order has been shipped and is in transit to your delivery address via our logistics partner.",
      stepIndex: 2,
      phase: "shipped",
      courier: "Maruti Couriers",
      awb: "",
      edd: eddDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      trackingUrl: undefined,
      refundNote: undefined,
    };
  }

  // Phase 3: Day 14+ → Delivery Failed
  const refundByDate = new Date(currentDate.getTime() + 14 * 86400000);
  return {
    status: "Delivery Failed",
    statusDetail: "Our delivery agent tried to reach you but was unable to contact you at the provided address. The package is now being returned to the seller.",
    stepIndex: 3,
    phase: "failed",
    courier: "Maruti Couriers",
    awb: "",
    edd: "—",
    trackingUrl: undefined,
    refundNote: `Refund will be initiated within 14 business days (by ${refundByDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}). The amount will be credited back to your original payment method.`,
  };
}

/**
 * Compute the display status for the account/orders page.
 * Uses the same 3-phase logic.
 */
export function computeAccountOrderStatus(createdAt: Date, rawStatus?: string): string {
  // If the raw status is not "Paid" (i.e. payment not confirmed), show as-is
  if (rawStatus && rawStatus !== "Paid") {
    if (rawStatus === "pending_payment") return "Awaiting Payment";
    return rawStatus;
  }

  const tracking = computeOrderTracking(createdAt);
  return tracking.status;
}
