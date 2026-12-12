import { NextResponse } from "next/server";
import {
  finalizeVerifiedRazorpayOrder,
  verifyRazorpayWebhookSignature,
  type RazorpayPaymentEntity,
} from "@/lib/razorpay";

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
    const signature = req.headers.get("x-razorpay-signature") || "";

    if (webhookSecret) {
      if (!signature || !verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
        return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
      }
    }

    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: { entity?: RazorpayPaymentEntity };
      };
    };

    const payment = event.payload?.payment?.entity;
    if (
      (event.event === "payment.captured" || event.event === "order.paid") &&
      payment?.id
    ) {
      const orderId = payment.notes?.orderId || "";
      await finalizeVerifiedRazorpayOrder({
        orderId,
        razorpayOrderId: payment.order_id,
        razorpayPaymentId: payment.id,
      });
    }

    return NextResponse.json({ received: true });
  } catch (error: unknown) {
    console.error("Razorpay webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
