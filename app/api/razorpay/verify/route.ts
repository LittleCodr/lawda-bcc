import { NextResponse } from "next/server";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  finalizeVerifiedRazorpayOrder,
  razorpayRequest,
  verifyRazorpaySignature,
  type RazorpayPaymentEntity,
} from "@/lib/razorpay";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orderId = String(body.orderId || "").trim();
    let razorpayOrderId = String(body.razorpay_order_id || body.razorpayOrderId || "").trim();
    let razorpayPaymentId = String(body.razorpay_payment_id || body.razorpayPaymentId || "").trim();
    const razorpaySignature = String(body.razorpay_signature || body.razorpaySignature || "").trim();

    if (!orderId && !razorpayOrderId && !razorpayPaymentId) {
      return NextResponse.json(
        { success: false, error: "Missing Razorpay payment identifiers" },
        { status: 400 }
      );
    }

    // Look up razorpayOrderId from Firestore if caller only provided orderId (e.g. page refresh)
    if (!razorpayOrderId && orderId) {
      const snap = await getDoc(doc(db, "orders", orderId));
      if (snap.exists()) {
        const d = snap.data() as {
          razorpayOrderId?: string;
          razorpayPaymentId?: string;
          status?: string;
        };
        if (d.razorpayOrderId) razorpayOrderId = d.razorpayOrderId;
        if (!razorpayPaymentId && d.razorpayPaymentId) razorpayPaymentId = d.razorpayPaymentId;
      }
    }

    // Primary path: verify cryptographic HMAC signature returned by Razorpay Checkout
    if (razorpayOrderId && razorpayPaymentId && razorpaySignature) {
      const valid = verifyRazorpaySignature({
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      });
      if (!valid) {
        return NextResponse.json(
          { success: false, error: "Invalid Razorpay payment signature" },
          { status: 400 }
        );
      }

      if (body.verifyOnly) {
        return NextResponse.json({
          success: true,
          orderId,
          razorpayOrderId,
          razorpayPaymentId,
        });
      }

      const result = await finalizeVerifiedRazorpayOrder({
        orderId,
        razorpayOrderId,
        razorpayPaymentId,
      });
      return NextResponse.json(result, { status: result.success ? 200 : 400 });
    }

    // Fallback path: if user refreshed success URL without signature, query Razorpay Order payments
    if (razorpayOrderId && !razorpayPaymentId) {
      const paymentsRes = await razorpayRequest<{ items?: RazorpayPaymentEntity[] }>(
        `/orders/${encodeURIComponent(razorpayOrderId)}/payments`
      );
      const paid = paymentsRes.items?.find(
        (p) => p.status === "captured" || p.status === "authorized"
      );
      if (paid) {
        razorpayPaymentId = paid.id;
      }
    }

    if (!razorpayPaymentId) {
      return NextResponse.json(
        { success: false, error: "No captured Razorpay payment found" },
        { status: 400 }
      );
    }

    const result = await finalizeVerifiedRazorpayOrder({
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
    });
    return NextResponse.json(result, { status: result.success ? 200 : 400 });
  } catch (error: unknown) {
    console.error("Razorpay verify route error:", error);
    const msg = error instanceof Error ? error.message : "Failed to verify Razorpay payment";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
