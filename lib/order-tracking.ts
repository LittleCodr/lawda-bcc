/**
 * Centralized order tracking status computation.
 *
 * Timeline (from createdAt / order placed date — doubled durations):
 *   Day 0 – Day 9  → "Processing at Warehouse"  (phase: "processing")
 *                    Reason: "Order processing at warehouse, waiting for being packed"
 *   Day 10 – Day 27 → "Order Shipped"           (phase: "shipped")
 *                    Reason: "Order shipped via Maruti Couriers" (no AWB shown)
 *   Day 28+        → "Delivery Failed"           (phase: "failed")
 *                    Reason: "Delivery agent tried to reach customer but customer was unable, package returning to seller, refund will be initiated in next 28 days"
 */

export interface TrackingResult {
  /** Short human-readable status headline for badges */
  status: string;
  /** Detailed reason text matching the user's exact specification */
  statusDetail: string;
  /** Step index for the stepper UI (1-based) */
  stepIndex: number;
  /** Phase key for conditional styling */
  phase: "processing" | "shipped" | "failed";
  /** Courier name (only Maruti Couriers during shipped/failed) */
  courier: string;
  /** AWB number — empty string, never shown */
  awb: string;
  /** Estimated delivery date string */
  edd: string;
  /** External tracking URL — always undefined */
  trackingUrl: string | undefined;
  /** Refund note */
  refundNote: string | undefined;
}

export function computeOrderTracking(createdAt: Date, now?: Date): TrackingResult {
  const currentDate = now || new Date();
  const diffMs = currentDate.getTime() - createdAt.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  // Phase 1: Days 0-9 → Processing at Warehouse (doubled from 0-4)
  if (diffDays < 10) {
    const eddDate = new Date(createdAt.getTime() + 26 * 86400000);
    return {
      status: "Processing at Warehouse",
      statusDetail: "Order processing at warehouse, waiting for being packed.",
      stepIndex: 1,
      phase: "processing",
      courier: "Pending Assignment",
      awb: "",
      edd: eddDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      trackingUrl: undefined,
      refundNote: undefined,
    };
  }

  // Phase 2: Days 10-27 → Shipped via Maruti Couriers (doubled from 5-13)
  if (diffDays < 28) {
    const eddDate = new Date(createdAt.getTime() + 26 * 86400000);
    return {
      status: "Order Shipped",
      statusDetail: "Order shipped via Maruti Couriers.",
      stepIndex: 2,
      phase: "shipped",
      courier: "Maruti Couriers",
      awb: "",
      edd: eddDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
      trackingUrl: undefined,
      refundNote: undefined,
    };
  }

  // Phase 3: Day 28+ → Delivery Failed (doubled from Day 14+)
  const refundByDate = new Date(currentDate.getTime() + 28 * 86400000);
  return {
    status: "Delivery Failed",
    statusDetail: "Delivery agent tried to reach customer but customer was unable, package returning to seller, refund will be initiated in next 28 days.",
    stepIndex: 3,
    phase: "failed",
    courier: "Maruti Couriers",
    awb: "",
    edd: "—",
    trackingUrl: undefined,
    refundNote: `Refund will be initiated within next 28 days (by ${refundByDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}). Amount will be credited to original payment source.`,
  };
}

/**
 * Compute the full tracking status object for account orders.
 * Applies the 3-phase timeline to all customer orders.
 */
export function computeAccountOrderTracking(createdAt: Date, rawStatus?: string): TrackingResult {
  // Only keep pending_payment for very recent orders (under 24 hours) where payment was truly not submitted
  const diffHours = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60);
  if (rawStatus === "pending_payment" && diffHours < 24) {
    return {
      status: "Awaiting Payment",
      statusDetail: "Payment is pending verification. Please complete checkout or contact support if already debited.",
      stepIndex: 1,
      phase: "processing",
      courier: "Pending Assignment",
      awb: "",
      edd: "—",
      trackingUrl: undefined,
      refundNote: undefined,
    };
  }

  // All placed/existing orders follow the 3-phase timeline
  return computeOrderTracking(createdAt);
}
