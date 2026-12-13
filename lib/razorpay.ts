import crypto from "crypto";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { dispatchVerifiedOrderConfirmation } from "@/lib/payu-order-email";
import { sendTelegramMessage } from "@/lib/telegram";

export interface RazorpayPaymentEntity {
  id: string;
  entity?: string;
  amount: number;
  currency?: string;
  status: string;
  order_id?: string;
  method?: string;
  email?: string;
  contact?: string;
  bank?: string | null;
  wallet?: string | null;
  vpa?: string | null;
  acquirer_data?: {
    rrn?: string | null;
    upi_transaction_id?: string | null;
    bank_transaction_id?: string | null;
    auth_code?: string | null;
  } | null;
  notes?: Record<string, string> | null;
}

export interface RazorpayOrderEntity {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status?: string;
  notes?: Record<string, string> | null;
}

export function getRazorpayCredentials(): { keyId: string; keySecret: string } {
  const keyId = (process.env.RAZORPAY_KEY_ID || "").trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured");
  }
  return { keyId, keySecret };
}

export async function razorpayRequest<T>(
  apiPath: string,
  init: { method?: "GET" | "POST"; body?: Record<string, unknown> } = {}
): Promise<T> {
  const { keyId, keySecret } = getRazorpayCredentials();
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  const res = await fetch(`https://api.razorpay.com/v1${apiPath}`, {
    method: init.method || "GET",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });

  const data = (await res.json()) as T & { error?: { description?: string; reason?: string } };
  if (!res.ok) {
    throw new Error(data?.error?.description || `Razorpay API error (${res.status})`);
  }
  return data;
}

export function verifyRazorpaySignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const { keySecret } = getRazorpayCredentials();
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.razorpaySignature.trim(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret: string
): boolean {
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signature.trim(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function resolveBankRef(payment: RazorpayPaymentEntity): string | null {
  const acq = payment.acquirer_data;
  if (!acq) return null;
  return acq.rrn || acq.upi_transaction_id || acq.bank_transaction_id || acq.auth_code || null;
}

/**
 * Fetches/captures the Razorpay payment, updates Firestore orders + user subcollection,
 * sends Telegram notification once, and triggers idempotent Brevo confirmation email.
 */
export async function finalizeVerifiedRazorpayOrder(params: {
  orderId: string;
  razorpayOrderId?: string;
  razorpayPaymentId: string;
}): Promise<{
  success: boolean;
  payment?: RazorpayPaymentEntity;
  order?: Record<string, unknown>;
  error?: string;
}> {
  let payment = await razorpayRequest<RazorpayPaymentEntity>(
    `/payments/${encodeURIComponent(params.razorpayPaymentId)}`
  );

  if (
    params.razorpayOrderId &&
    payment.order_id &&
    payment.order_id !== params.razorpayOrderId
  ) {
    return { success: false, error: "Payment order mismatch" };
  }

  // Capture if merchant account is set to manual capture
  if (payment.status === "authorized") {
    payment = await razorpayRequest<RazorpayPaymentEntity>(
      `/payments/${encodeURIComponent(payment.id)}/capture`,
      {
        method: "POST",
        body: {
          amount: payment.amount,
          currency: payment.currency || "INR",
        },
      }
    );
  }

  if (payment.status !== "captured") {
    return {
      success: false,
      payment,
      error: `Payment status is ${payment.status}`,
    };
  }

  const orderId =
    params.orderId ||
    payment.notes?.orderId ||
    payment.order_id ||
    "";

  if (!orderId) {
    return { success: false, error: "Missing orderId" };
  }

  const amountRupees = Number((payment.amount / 100).toFixed(2));
  const paymentMode = (payment.method || "UPI").toUpperCase();
  const bankRefNum = resolveBankRef(payment);
  const resolvedRazorpayOrderId = params.razorpayOrderId || payment.order_id || "";

  const paymentUpdate = {
    orderId,
    status: "Paid",
    trackingPhase: "processing",
    trackingStatus: "Processing at Warehouse",
    trackingDetail: "Order processing at warehouse, waiting for being packed.",
    trackingCourier: "Pending Assignment",
    courier: "Pending Assignment",
    awb: "",
    paymentMethod: "razorpay",
    razorpayOrderId: resolvedRazorpayOrderId,
    razorpayPaymentId: payment.id,
    bankRefNum,
    paymentMode,
    amountPaid: amountRupees,
    paidAt: new Date(),
    updatedAt: new Date(),
  };

  let existingOrder: Record<string, unknown> = {};
  let wasAlreadyPaid = false;

  try {
    const rootRef = doc(db, "orders", orderId);
    const prevSnap = await getDoc(rootRef);
    if (prevSnap.exists()) {
      existingOrder = prevSnap.data() as Record<string, unknown>;
      wasAlreadyPaid = existingOrder.status === "Paid";
    }

    await setDoc(rootRef, paymentUpdate, { merge: true });

    const userId =
      (typeof existingOrder.userId === "string" && existingOrder.userId) ||
      payment.notes?.userId ||
      "";
    if (userId) {
      await setDoc(doc(db, "users", userId, "orders", orderId), paymentUpdate, {
        merge: true,
      });
    }
  } catch (dbErr) {
    console.error("Firestore update error during Razorpay verify:", dbErr);
  }

  const shipping = (existingOrder.shippingDetails || {}) as Record<string, string | undefined>;
  const customerName = shipping.name || payment.notes?.customerName || "Customer";
  const customerEmail = shipping.email || payment.email || payment.notes?.customerEmail || "";
  const customerPhone = shipping.phone || payment.contact || payment.notes?.customerPhone || "N/A";
  const itemsList = Array.isArray(existingOrder.items)
    ? (existingOrder.items as Array<{ title?: string; quantity?: number; isFree?: boolean }>)
    : [];
  const productInfo =
    itemsList
      .filter((i) => !i.isFree)
      .map((i) => `${i.title || "Perfume"} (${i.quantity || 1})`)
      .join(", ") || "Octopus Perfume Order";

  if (!wasAlreadyPaid) {
    const tgMessage =
      `✅ *New Order Paid & Verified! (Razorpay)*\n\n` +
      `*Order ID:* \`${orderId}\`\n` +
      `*Amount:* ₹${amountRupees.toLocaleString("en-IN")}\n` +
      `*Payment ID:* \`${payment.id}\`\n` +
      `*Mode:* ${paymentMode}${bankRefNum ? ` (${bankRefNum})` : ""}\n\n` +
      `*Customer Details:*\n` +
      `*Name:* ${customerName}\n` +
      `*Email:* ${customerEmail || "N/A"}\n` +
      `*Phone:* ${customerPhone}\n\n` +
      `*Product Details:*\n` +
      `${productInfo}`;

    await sendTelegramMessage(tgMessage).catch((err) =>
      console.error("Telegram Razorpay alert error:", err)
    );
  }

  const emailDispatch = await dispatchVerifiedOrderConfirmation({
    orderId,
    payuEmail: customerEmail,
    payuName: customerName,
    amountPaid: amountRupees,
    productInfo,
    paymentMode: `${paymentMode} (Razorpay)`,
    transactionId: payment.id,
    fallbackUserId:
      typeof existingOrder.userId === "string"
        ? existingOrder.userId
        : payment.notes?.userId,
  });

  const mergedOrder: Record<string, unknown> = {
    ...existingOrder,
    ...paymentUpdate,
    ...(emailDispatch.sent ? { confirmationEmailSent: true } : {}),
  };

  return {
    success: true,
    payment,
    order: mergedOrder,
  };
}
