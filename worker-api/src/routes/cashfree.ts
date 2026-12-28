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
  jsonResponse,
  parseRequestDevice,
  sendTelegramMessage,
} from "../utils";

const MYINTERNSHIPS_VERIFY_URL = "https://myinternships.online/api/payment/cashfree-verify";

export async function handleCashfreeInit(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json()) as {
      orderId?: string;
      txnid?: string;
      amount?: number | string;
      email?: string;
      phone?: string;
      name?: string;
      firstname?: string;
      productinfo?: string;
      cartSummary?: string;
      userId?: string;
      sessionId?: string;
      clientInfo?: Record<string, unknown>;
      shipping?: Record<string, string | undefined>;
      promoCode?: string;
      promoCodes?: unknown;
      deliveryMethod?: string;
      items?: Array<{ id?: string; variantId?: string; isFree?: boolean; title?: string; variantTitle?: string; quantity?: number; price?: number }>;
    };

    const orderId = String(body.orderId || body.txnid || `ORD-${Date.now()}`).trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const name = String(body.name || body.firstname || "Customer").trim() || "Customer";
    const productinfo = String(body.productinfo || body.cartSummary || "Octopus Perfumes Order").slice(0, 200);
    const shipping = body.shipping || {};
    const items = Array.isArray(body.items) ? body.items : [];
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";

    const isAdminTest = [
      "littlecodr@gmail.com",
      "hello@buyoctopusperfume.in",
      "support@buyoctopusperfume.in",
    ].includes(email);

    const verifiedPricing = await computeVerifiedServerPricing({
      items: items as RawCartItemInput[],
      promoCode: body.promoCode,
      promoCodes: body.promoCodes,
      deliveryMethod: body.deliveryMethod,
      email,
      phone,
      userId: body.userId,
    });
    if (!verifiedPricing.ok) {
      return jsonResponse(
        { error: verifiedPricing.promoError || verifiedPricing.error || "Invalid order amount" },
        400
      );
    }

    const payableInr = isAdminTest ? 1 : verifiedPricing.finalTotal;

    if (!payableInr || payableInr <= 0) {
      return jsonResponse({ error: "Invalid order amount" }, 400);
    }

    const deviceInfo = parseRequestDevice(req, body.clientInfo);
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
              (i) =>
                `• ${i.title || "Perfume"}${i.variantTitle ? ` (${i.variantTitle})` : ""} x ${i.quantity || 1} - ₹${(Number(i.price || 0) * Number(i.quantity || 1)).toLocaleString("en-IN")}`
            )
            .join("\n")
        : `• ${productinfo}`;

    const tgMessage =
      `🟠 *Payment Initiated! (Cashfree Proxy Checkout)*\n\n` +
      `🆔 *Order ID:* \`${orderId}\`\n` +
      `💵 *Payable Amount:* ₹${payableInr.toLocaleString("en-IN")}\n` +
      `💳 *Mode:* Cashfree Cross-Domain (myinternships.online)\n\n` +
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

    if (sessionId) {
      await fsSetMerge(`cart_sessions/${sessionId}`, {
        sessionId,
        items,
        totalItems: items.reduce((acc, i) => acc + (i.quantity || 1), 0),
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
      ok: true,
      orderId,
      amount: payableInr,
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Unable to initialize Cashfree session" },
      500
    );
  }
}

export async function handleCashfreeVerify(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json()) as {
      orderId?: string;
      cashfreeOrderId?: string;
      paymentId?: string;
    };

    const orderId = String(body.orderId || "").trim();
    if (!orderId) {
      return jsonResponse({ success: false, error: "orderId is required" }, 400);
    }

    let existingOrder: Record<string, unknown> = {};
    let wasAlreadyPaid = false;
    try {
      const rootSnap = await fsGetDoc(`orders/${orderId}`);
      if (rootSnap.exists) {
        existingOrder = rootSnap.data;
        wasAlreadyPaid = existingOrder.status === "Paid";
      }
    } catch (dbReadErr) {
      console.warn("Firestore read failed during Cashfree verify:", dbReadErr);
    }

    const lookupOrderId =
      String(body.cashfreeOrderId || "").trim() ||
      (typeof existingOrder.cashfreeOrderId === "string" ? existingOrder.cashfreeOrderId : "") ||
      orderId;

    const cfRes = await fetch(MYINTERNSHIPS_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ orderId: lookupOrderId }),
    });

    const cfData = (await cfRes.json().catch(() => null)) as {
      success?: boolean;
      orderId?: string;
      paymentId?: string;
      amount?: number;
      paymentMethod?: string;
      error?: string;
    } | null;

    if (!cfRes.ok || !cfData?.success) {
      return jsonResponse(
        {
          success: false,
          error: cfData?.error || "Cashfree payment could not be verified",
        },
        400
      );
    }

    const paidRupees = Number(cfData.amount || existingOrder.total || 0);
    const shipping = (existingOrder.shippingDetails || {}) as Record<string, string | undefined>;
    const customerName = shipping.name || "Customer";
    const customerEmail = (shipping.email || "").trim().toLowerCase();
    const customerPhone = shipping.phone || "N/A";
    const isAdminTest = [
      "littlecodr@gmail.com",
      "hello@buyoctopusperfume.in",
      "support@buyoctopusperfume.in",
    ].includes(customerEmail);

    const expectedTotal = Number(existingOrder.total || 0);
    if (!isAdminTest && expectedTotal > 0 && paidRupees > 0 && paidRupees + 1 < expectedTotal) {
      return jsonResponse(
        { success: false, error: "Cashfree paid amount is lower than order total" },
        400
      );
    }

    const paymentId = String(cfData.paymentId || body.paymentId || `cf_${lookupOrderId}`);
    const paymentMethodRaw = String(cfData.paymentMethod || "UPI / Prepaid");
    const formattedMode = paymentMethodRaw.toLowerCase().includes("cashfree")
      ? paymentMethodRaw
      : `${paymentMethodRaw.toUpperCase()} (Cashfree)`;

    const paymentUpdate: Record<string, unknown> = {
      orderId,
      status: "Paid",
      trackingPhase: "processing",
      trackingStatus: "Processing at Warehouse",
      trackingDetail: "Order processing at warehouse, waiting for being packed.",
      trackingCourier: "Pending Assignment",
      courier: "Pending Assignment",
      awb: "",
      paymentMethod: "cashfree",
      cashfreeOrderId: lookupOrderId,
      cashfreePaymentId: paymentId,
      bankRefNum: paymentId,
      paymentMode: formattedMode,
      amountPaid: paidRupees,
      paidAt: new Date(),
      updatedAt: new Date(),
    };

    try {
      await fsSetMerge(`orders/${orderId}`, paymentUpdate);
      const userId = typeof existingOrder.userId === "string" ? existingOrder.userId : "";
      if (userId) {
        await fsSetMerge(`users/${userId}/orders/${orderId}`, paymentUpdate);
      }
      if (typeof existingOrder.promoCode === "string") {
        await markWelcomeCodeRedeemed({
          email: customerEmail,
          promoCode: existingOrder.promoCode,
          orderId,
        });
      }
    } catch (dbWriteErr) {
      console.error("Firestore write failed during Cashfree verify:", dbWriteErr);
    }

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
        `✅ *New Order Paid & Verified! (Cashfree Proxy)*\n\n` +
        `*Order ID:* \`${orderId}\`\n` +
        `*Cashfree Ref:* \`${paymentId}\`\n` +
        `*Amount:* ₹${paidRupees.toLocaleString("en-IN")}\n` +
        `*Mode:* ${formattedMode}\n\n` +
        `*Customer Details:*\n` +
        `*Name:* ${customerName}\n` +
        `*Email:* ${customerEmail || "N/A"}\n` +
        `*Phone:* ${customerPhone}\n\n` +
        `*Product Details:*\n` +
        `${productInfo}`;
      await sendTelegramMessage(env, tgMessage);
    }

    const emailDispatch = await dispatchVerifiedOrderConfirmation(env, {
      orderId,
      payuEmail: customerEmail,
      payuName: customerName,
      amountPaid: paidRupees,
      productInfo,
      paymentMode: formattedMode,
      transactionId: paymentId,
      fallbackUserId: typeof existingOrder.userId === "string" ? existingOrder.userId : "",
    });

    return jsonResponse({
      success: true,
      orderId,
      paymentId,
      amount: paidRupees,
      paymentMethod: formattedMode,
      emailSent: emailDispatch.sent,
      order: {
        ...existingOrder,
        ...paymentUpdate,
      },
    });
  } catch (err) {
    return jsonResponse(
      { success: false, error: err instanceof Error ? err.message : "Cashfree verification failed" },
      500
    );
  }
}
