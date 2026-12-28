import type { Env } from "../types";
import { fsGetDoc, fsSetMerge } from "../firestore";
import {
  computeVerifiedServerPricing,
  markWelcomeCodeRedeemed,
  type RawCartItemInput,
} from "../pricing";
import {
  dispatchVerifiedOrderConfirmation,
  formatISTDate,
  hmacSha256Hex,
  jsonResponse,
  parseRequestDevice,
  razorpayRequest,
  sendTelegramMessage,
  timingSafeEqualHex,
} from "../utils";

interface RazorpayOrderEntity {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
}

interface RazorpayPaymentEntity {
  id: string;
  order_id?: string;
  amount: number;
  currency?: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method?: string;
  email?: string;
  contact?: string;
  notes?: Record<string, string>;
  acquirer_data?: {
    rrn?: string;
    bank_transaction_id?: string;
    upi_transaction_id?: string;
  };
}

function resolveBankRef(payment: RazorpayPaymentEntity): string {
  const acq = payment.acquirer_data;
  return acq?.upi_transaction_id || acq?.rrn || acq?.bank_transaction_id || "";
}

async function finalizeVerifiedRazorpayOrder(
  env: Env,
  params: {
    orderId?: string;
    razorpayOrderId?: string;
    payment: RazorpayPaymentEntity;
    skipEmailDispatch?: boolean;
  }
) {
  const { payment } = params;
  const orderId =
    params.orderId ||
    payment.notes?.orderId ||
    params.razorpayOrderId ||
    payment.order_id ||
    "";

  if (!orderId) return { success: false, error: "Missing orderId" };

  const amountRupees = Number((payment.amount / 100).toFixed(2));
  const paymentMode = (payment.method || "UPI").toUpperCase();
  const bankRefNum = resolveBankRef(payment);
  const resolvedRazorpayOrderId = params.razorpayOrderId || payment.order_id || "";

  const paymentUpdate: Record<string, unknown> = {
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
    const rootSnap = await fsGetDoc(`orders/${orderId}`);
    if (rootSnap.exists) {
      existingOrder = rootSnap.data;
      wasAlreadyPaid = existingOrder.status === "Paid";
    }
    await fsSetMerge(`orders/${orderId}`, paymentUpdate);
    const userId =
      (typeof existingOrder.userId === "string" && existingOrder.userId) ||
      payment.notes?.userId ||
      "";
    if (userId) {
      await fsSetMerge(`users/${userId}/orders/${orderId}`, paymentUpdate);
    }
    if (typeof existingOrder.promoCode === "string") {
      const shipEmail =
        ((existingOrder.shippingDetails as Record<string, unknown> | undefined)?.email as string) ||
        payment.email ||
        payment.notes?.customerEmail ||
        "";
      await markWelcomeCodeRedeemed({
        email: shipEmail,
        promoCode: existingOrder.promoCode,
        orderId,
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
    await sendTelegramMessage(env, tgMessage);
  }

  let emailSent = false;
  if (!params.skipEmailDispatch) {
    const emailDispatch = await dispatchVerifiedOrderConfirmation(env, {
      orderId,
      payuEmail: customerEmail,
      payuName: customerName,
      amountPaid: amountRupees,
      productInfo,
      paymentMode: `${paymentMode} (Razorpay)`,
      transactionId: payment.id,
      fallbackUserId:
        (typeof existingOrder.userId === "string" && existingOrder.userId) ||
        payment.notes?.userId ||
        "",
    });
    emailSent = emailDispatch.sent;
  }

  return {
    success: true,
    orderId,
    payment,
    emailSent,
    order: {
      ...existingOrder,
      ...paymentUpdate,
      confirmationEmailSent: existingOrder.confirmationEmailSent === true || emailSent,
    },
  };
}

export async function handleRazorpayCreateOrder(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const orderId = String(body.orderId || body.txnid || `ORD-${Date.now()}`).trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
    const name = String(body.name || body.firstname || "Customer").trim() || "Customer";
    const storefront = String(body.storefront || "octopusperfumes").trim();
    const skipExternalNotify = Boolean(body.skipExternalNotify);
    const productinfo = String(body.productinfo || body.cartSummary || `${storefront} Order`).trim();
    const userId = String(body.userId || "").trim();
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    const shipping = (body.shipping || {}) as Record<string, string | undefined>;
    const items = Array.isArray(body.items) ? (body.items as RawCartItemInput[]) : [];
    const promoCode = typeof body.promoCode === "string" ? body.promoCode : "";
    const deliveryMethod = typeof body.deliveryMethod === "string" ? body.deliveryMethod : "india";

    const isAdmin = [
      "littlecodr@gmail.com",
      "hello@buyoctopusperfume.in",
      "support@buyoctopusperfume.in",
    ].includes(email.toLowerCase());

    let verifiedPricing: Awaited<ReturnType<typeof computeVerifiedServerPricing>> | null = null;
    if (storefront === "octopusperfumes") {
      verifiedPricing = await computeVerifiedServerPricing({
        items,
        promoCode,
        promoCodes: body.promoCodes,
        deliveryMethod,
        email,
        phone,
        userId,
      });
      if (!verifiedPricing.ok) {
        return jsonResponse(
          { error: verifiedPricing.promoError || verifiedPricing.error || "Invalid order calculation" },
          400
        );
      }
    }

    const rawAmount = Number(body.amount);
    const payableInr = isAdmin
      ? 1
      : verifiedPricing
      ? verifiedPricing.finalTotal
      : rawAmount;
    if (!Number.isFinite(payableInr) || payableInr <= 0) {
      return jsonResponse({ error: "Invalid order amount" }, 400);
    }
    const amountPaise = Math.max(100, Math.round(payableInr * 100));

    const rzpOrder = await razorpayRequest<RazorpayOrderEntity>(env, "/orders", {
      method: "POST",
      body: {
        amount: amountPaise,
        currency: "INR",
        receipt: orderId.slice(0, 40),
        notes: {
          orderId,
          store: storefront,
          userId,
          customerName: name.slice(0, 120),
          customerEmail: email.slice(0, 120),
          customerPhone: phone,
          productinfo: productinfo.slice(0, 200),
        },
      },
    });

    const deviceInfo = parseRequestDevice(
      req,
      typeof body.clientInfo === "object" && body.clientInfo ? (body.clientInfo as Record<string, unknown>) : undefined
    );

    if (!skipExternalNotify) {
      await fsSetMerge(`orders/${orderId}`, {
        razorpayOrderId: rzpOrder.id,
        paymentMethod: "razorpay",
        updatedAt: new Date(),
      }).catch(() => {});

      if (userId && !userId.startsWith("guest_")) {
        await fsSetMerge(`users/${userId}/orders/${orderId}`, {
          razorpayOrderId: rzpOrder.id,
          paymentMethod: "razorpay",
          updatedAt: new Date(),
        }).catch(() => {});
      }

      const timeIST = formatISTDate();
      const addressLine = [
        shipping.address,
        shipping.city,
        shipping.state,
        shipping.pincode ? `PIN: ${shipping.pincode}` : "",
      ]
        .filter(Boolean)
        .join(", ");

      const itemsSummary =
        items.length > 0
          ? items
              .map(
                (i: { title?: string; variantTitle?: string; quantity?: number; price?: number }) =>
                  `• ${i.title || "Perfume"}${i.variantTitle ? ` (${i.variantTitle})` : ""} x ${i.quantity || 1} - ₹${(i.price || 0) * (i.quantity || 1)}`
              )
              .join("\n")
          : `• ${productinfo}`;

      const tgMessage =
        `🟠 *Payment Initiated! (Razorpay Checkout)*\n\n` +
        `🆔 *Order ID:* \`${orderId}\`\n` +
        `🧾 *Razorpay Order:* \`${rzpOrder.id}\`\n` +
        `💵 *Payable Amount:* ₹${payableInr.toLocaleString("en-IN")}\n` +
        `💳 *Mode:* Razorpay In-Page (UPI / Cards / NetBanking)\n\n` +
        `👤 *Customer Details:*\n` +
        `• *Name:* ${name}\n` +
        `• *Phone:* ${phone || "N/A"}\n` +
        `• *Email:* ${email || "N/A"}\n` +
        (addressLine ? `• *Destination:* ${addressLine}\n\n` : `\n`) +
        `🛍 *Products:*\n` +
        `${itemsSummary}\n\n` +
        `📱 *Device:* ${deviceInfo.deviceDisplay}\n` +
        `📐 *Screen:* ${deviceInfo.screen || "N/A"}\n` +
        `🌐 *IP:* \`${deviceInfo.ip}\`\n` +
        `📍 *Location:* ${deviceInfo.locationDisplay}\n` +
        `⏱ *Time:* ${timeIST}`;

      await sendTelegramMessage(env, tgMessage);
    }

    if (sessionId) {
      await fsSetMerge(`cart_sessions/${sessionId}`, {
        sessionId,
        items,
        totalItems: items.reduce((acc: number, i: { quantity?: number }) => acc + (i.quantity || 1), 0),
        subtotal: payableInr,
        deviceInfo,
        status: "payment_initiated",
        orderId,
        customer: {
          name,
          phone,
          email,
          city: shipping.city || "",
          state: shipping.state || "",
          pincode: shipping.pincode || "",
        },
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
    }

    return jsonResponse({
      key: env.RAZORPAY_KEY_ID,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      orderId,
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Unable to initialize Razorpay order" },
      500
    );
  }
}

export async function handleRazorpayVerify(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json()) as {
      orderId?: string;
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
      skipExternalNotify?: boolean;
    };

    const rzpOrderId = String(body.razorpay_order_id || "").trim();
    const rzpPaymentId = String(body.razorpay_payment_id || "").trim();
    const rzpSignature = String(body.razorpay_signature || "").trim();
    let orderId = String(body.orderId || "").trim();

    if (rzpOrderId && rzpPaymentId && rzpSignature) {
      if (!env.RAZORPAY_KEY_SECRET) {
        return jsonResponse({ success: false, error: "Razorpay secret missing" }, 500);
      }
      const expected = await hmacSha256Hex(env.RAZORPAY_KEY_SECRET, `${rzpOrderId}|${rzpPaymentId}`);
      if (!timingSafeEqualHex(expected, rzpSignature)) {
        return jsonResponse({ success: false, error: "Payment signature mismatch" }, 400);
      }
      if ((body as { verifyOnly?: boolean }).verifyOnly) {
        return jsonResponse({
          success: true,
          orderId,
          razorpayOrderId: rzpOrderId,
          razorpayPaymentId: rzpPaymentId,
        });
      }
    }

    let resolvedPaymentId = rzpPaymentId;
    let resolvedOrderEntityId = rzpOrderId;

    if (!resolvedPaymentId && orderId) {
      const orderSnap = await fsGetDoc(`orders/${orderId}`);
      if (orderSnap.exists) {
        if (typeof orderSnap.data.razorpayOrderId === "string" && !resolvedOrderEntityId) {
          resolvedOrderEntityId = orderSnap.data.razorpayOrderId;
        }
        if (typeof orderSnap.data.razorpayPaymentId === "string") {
          resolvedPaymentId = orderSnap.data.razorpayPaymentId;
        }
      }
    }

    if (!resolvedPaymentId && resolvedOrderEntityId) {
      const list = await razorpayRequest<{ items?: RazorpayPaymentEntity[] }>(
        env,
        `/orders/${encodeURIComponent(resolvedOrderEntityId)}/payments`
      );
      const valid = (list.items || []).find(
        (p) => p.status === "captured" || p.status === "authorized"
      );
      if (valid) resolvedPaymentId = valid.id;
    }

    if (!resolvedPaymentId) {
      return jsonResponse({ success: false, error: "No verified Razorpay payment found" }, 400);
    }

    let payment = await razorpayRequest<RazorpayPaymentEntity>(
      env,
      `/payments/${encodeURIComponent(resolvedPaymentId)}`
    );

    if (payment.status === "authorized") {
      payment = await razorpayRequest<RazorpayPaymentEntity>(
        env,
        `/payments/${encodeURIComponent(payment.id)}/capture`,
        {
          method: "POST",
          body: { amount: payment.amount, currency: payment.currency || "INR" },
        }
      );
    }

    if (payment.status !== "captured") {
      return jsonResponse({
        success: false,
        status: payment.status,
        error: `Payment status is ${payment.status}`,
      });
    }

    if (!orderId) orderId = payment.notes?.orderId || "";
    const skipExternal =
      Boolean(body.skipExternalNotify) ||
      Boolean(payment.notes?.store && payment.notes.store !== "octopusperfumes");

    if (skipExternal) {
      return jsonResponse({
        success: true,
        status: "Paid",
        verifiedOnly: true,
        payment: {
          id: payment.id,
          order_id: payment.order_id,
          amount: payment.amount,
          currency: payment.currency,
          method: payment.method,
          email: payment.email,
          contact: payment.contact,
          acquirer_data: payment.acquirer_data,
        },
      });
    }

    const finalized = await finalizeVerifiedRazorpayOrder(env, {
      orderId,
      razorpayOrderId: resolvedOrderEntityId || payment.order_id,
      payment,
    });

    if (!finalized.success) {
      return jsonResponse({ success: false, error: finalized.error || "Unable to verify" }, 400);
    }

    return jsonResponse({
      success: true,
      status: "Paid",
      emailDispatched: finalized.emailSent,
      payment: {
        id: payment.id,
        order_id: payment.order_id,
        amount: payment.amount,
        currency: payment.currency,
        method: payment.method,
        email: payment.email,
        contact: payment.contact,
        acquirer_data: payment.acquirer_data,
      },
      order: finalized.order,
    });
  } catch (err) {
    return jsonResponse(
      { success: false, error: err instanceof Error ? err.message : "Razorpay verification failed" },
      500
    );
  }
}

export async function handleRazorpayWebhook(req: Request, env: Env): Promise<Response> {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";
    const webhookSecret = env.RAZORPAY_WEBHOOK_SECRET || env.RAZORPAY_KEY_SECRET;
    if (webhookSecret && signature) {
      const expected = await hmacSha256Hex(webhookSecret, rawBody);
      if (!timingSafeEqualHex(expected, signature)) {
        return jsonResponse({ error: "Invalid webhook signature" }, 400);
      }
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: { payment?: { entity?: RazorpayPaymentEntity } };
    };
    const event = payload.event || "";
    const paymentEntity = payload.payload?.payment?.entity;

    if (
      (event === "payment.captured" || event === "order.paid") &&
      paymentEntity?.id
    ) {
      await finalizeVerifiedRazorpayOrder(env, {
        orderId: paymentEntity.notes?.orderId,
        razorpayOrderId: paymentEntity.order_id,
        payment: paymentEntity,
      });
    }

    return jsonResponse({ received: true });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Webhook error" },
      400
    );
  }
}
