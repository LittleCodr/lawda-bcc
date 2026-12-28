import type { Env } from "../types";
import { fsGetDoc, fsSetMerge } from "../firestore";
import {
  computeVerifiedServerPricing,
  markWelcomeCodeRedeemed,
  type RawCartItemInput,
} from "../pricing";
import {
  CORS_HEADERS,
  dispatchVerifiedOrderConfirmation,
  formatISTDate,
  jsonResponse,
  parseRequestDevice,
  sendTelegramMessage,
  sha512Hex,
} from "../utils";

export async function handlePayuHash(req: Request, env: Request extends never ? never : Env): Promise<Response> {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const txnid = String(body.txnid || body.orderId || `ORD-${Date.now()}`).trim();
    const rawAmount = body.amount;
    const firstname =
      String(body.firstname || body.name || "Customer")
        .replace(/[^a-zA-Z ]/g, "")
        .trim() || "Customer";
    const email = String(body.email || "customer@buyoctopusperfume.in").trim();
    const phone = String(body.phone || "").replace(/\D/g, "").slice(-10) || "9999999999";
    const productinfo =
      String(body.productinfo || body.cartSummary || "Order Payment")
        .replace(/[^a-zA-Z0-9 ]/g, "")
        .trim() || "Order Payment";

    const udf1 = String(body.udf1 || "octopusperfumes")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .trim();
    const udf2 = String(body.udf2 || body.userId || body.uid || "")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .trim();
    const udf3 = String(body.udf3 || body.plan || "")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .trim();
    const udf4 = String(body.udf4 || body.from || "")
      .replace(/[^a-zA-Z0-9_-]/g, "")
      .trim();
    const udf5 = "";

    const key = env.PAYU_MERCHANT_KEY;
    const salt = env.PAYU_MERCHANT_SALT;
    if (!key || !salt) {
      return jsonResponse({ error: "PayU gateway not configured" }, 500);
    }

    if (!txnid || (!Array.isArray(body.items) && (rawAmount === undefined || rawAmount === null || rawAmount === ""))) {
      return jsonResponse({ error: "Missing required parameters: txnid or amount" }, 400);
    }

    const items = Array.isArray(body.items) ? (body.items as RawCartItemInput[]) : [];
    const promoCode = typeof body.promoCode === "string" ? body.promoCode : "";
    const deliveryMethod = typeof body.deliveryMethod === "string" ? body.deliveryMethod : "india";

    const isAdmin = [
      "littlecodr@gmail.com",
      "hello@buyoctopusperfume.in",
      "support@buyoctopusperfume.in",
    ].includes(email.toLowerCase());

    let verifiedPricing: Awaited<ReturnType<typeof computeVerifiedServerPricing>> | null = null;
    if (udf1 === "octopusperfumes") {
      verifiedPricing = await computeVerifiedServerPricing({
        items,
        promoCode,
        promoCodes: body.promoCodes,
        deliveryMethod,
        email,
        phone,
        userId: udf2,
      });
      if (!verifiedPricing.ok) {
        return jsonResponse(
          { error: verifiedPricing.promoError || verifiedPricing.error || "Invalid order calculation" },
          400
        );
      }
    }

    const numAmount = isAdmin
      ? 1.0
      : verifiedPricing
      ? verifiedPricing.finalTotal
      : Number(rawAmount);

    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      return jsonResponse({ error: "Invalid payable order amount" }, 400);
    }

    const amountStr = numAmount.toFixed(2);

    const hashString = `${key}|${txnid}|${amountStr}|${productinfo}|${firstname}|${email}|${udf1}|${udf2}|${udf3}|${udf4}|${udf5}||||||${salt}`;
    const hash = await sha512Hex(hashString);

    // Always callback to this Worker origin so PayU POST lands cleanly before 302 redirect to storefront
    const workerOrigin = new URL(req.url).origin;
    const surl = `${workerOrigin}/api/payu/callback`;
    const furl = `${workerOrigin}/api/payu/callback`;
    const action = env.PAYU_URL || "https://secure.payu.in/_payment";

    const deviceInfo = parseRequestDevice(
      req,
      typeof body.clientInfo === "object" && body.clientInfo ? (body.clientInfo as Record<string, unknown>) : undefined
    );
    const shipping = (body.shipping || {}) as Record<string, string | undefined>;
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";

    if (udf1 === "octopusperfumes" && verifiedPricing) {
      const cleanOrderId = txnid.replace(/_PREPAY_\d+$/, "");
      const serverOrderPricing = {
        subtotal: verifiedPricing.subtotal,
        autoDiscount: verifiedPricing.autoDiscountAmount,
        promoDiscount: verifiedPricing.promoDiscountAmount,
        discountAmount: verifiedPricing.totalDiscount,
        promoCode: verifiedPricing.promoCode || null,
        shippingFee: verifiedPricing.shippingFee,
        total: isAdmin ? 1 : verifiedPricing.finalTotal,
        updatedAt: new Date(),
      };
      await fsSetMerge(`orders/${cleanOrderId}`, serverOrderPricing).catch(() => {});
      if (udf2 && !udf2.startsWith("guest_")) {
        await fsSetMerge(`users/${udf2}/orders/${cleanOrderId}`, serverOrderPricing).catch(() => {});
      }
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

    const isSarkarPerfumes = udf1 === "sarkarperfumes";
    const isTheSouledStore = udf1 === "thesouledstore" || udf1 === "souledstore";
    const isShophyphen = udf1 === "shophyphen" || udf1 === "hyphen";
    const isWlues = udf1 === "wlues";
    const isUnderneat = udf1 === "underneat" || udf1 === "underneatbykusha";
    const isNamoNarayana = udf1 === "namonarayanaghee";
    const isInternshipsHub = udf1 === "internshipshub" || udf1 === "internships-hub";
    const isMyInternships =
      udf1 === "myinternships" || udf1 === "myinternships.online" || udf1.startsWith("myinternship");

    if (!isSarkarPerfumes && !isTheSouledStore && !isShophyphen && !isWlues) {
      if (isUnderneat && env.UNDERNEAT_TG_BOT_TOKEN) {
        await sendTelegramMessage(
          env,
          `🟠 *Payment Initiated on Underneat (PayU Gateway)*\n\n🆔 *Order ID:* \`${txnid}\`\n💵 *Amount:* ₹${numAmount}\n👤 *Customer:* ${firstname} (${phone})\n📧 *Email:* ${email}\n🛍 *Items:* ${productinfo}`,
          env.UNDERNEAT_TG_BOT_TOKEN
        );
      } else if (isNamoNarayana && env.NAMONARAYANA_TG_BOT_TOKEN) {
        await sendTelegramMessage(
          env,
          `🟠 *Payment Initiated on Namo Narayana (PayU Gateway)*\n\n🆔 *Order ID:* \`${txnid}\`\n💵 *Amount:* ₹${numAmount}\n👤 *Customer:* ${firstname} (${phone})\n📧 *Email:* ${email}\n🛍 *Items:* ${productinfo}`,
          env.NAMONARAYANA_TG_BOT_TOKEN
        );
      } else if (isInternshipsHub) {
        await sendTelegramMessage(
          env,
          `🎓 *Payment Initiated on InternshipsHub (PayU Gateway)*\n\n🆔 *Order ID:* \`${txnid}\`\n💵 *Payable Amount:* ₹${numAmount}\n🏷️ *Plan:* ${productinfo}\n👤 *Candidate:* ${firstname} (${phone})\n📧 *Email:* ${email}\n⏱ *Time:* ${timeIST}`
        );
      } else if (isMyInternships) {
        await sendTelegramMessage(
          env,
          `🎓 *Payment Initiated on myinternships.online (PayU Gateway)*\n\n🆔 *Order ID:* \`${txnid}\`\n💵 *Payable Amount:* ₹${numAmount}\n🏷️ *Plan:* ${udf3 || "Lifetime Pass"}\n👤 *Candidate:* ${firstname} (${phone})\n📧 *Email:* ${email}\n💼 *Slug:* ${udf4 || "Direct"}\n⏱ *Time:* ${timeIST}`
        );
      } else {
        const tgMessage =
          `🟠 *Payment Initiated! (PayU Gateway)*\n\n` +
          `🆔 *Order ID:* \`${txnid}\`\n` +
          `💵 *Payable Amount:* ₹${numAmount.toLocaleString("en-IN")}\n` +
          `💳 *Mode:* Prepaid Online (PayU Secure)\n\n` +
          `👤 *Customer Details:*\n` +
          `• *Name:* ${firstname}\n` +
          `• *Phone:* ${phone}\n` +
          `• *Email:* ${email}\n` +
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
          subtotal: numAmount,
          deviceInfo,
          status: "payment_initiated",
          orderId: txnid,
          customer: {
            name: firstname,
            phone,
            email,
            city: shipping.city || "",
            state: shipping.state || "",
            pincode: shipping.pincode || "",
          },
          updatedAt: new Date().toISOString(),
        }).catch((err) => console.error("cart_sessions merge error:", err));
      }
    }

    return jsonResponse({
      action,
      key,
      txnid,
      amount: amountStr,
      productinfo,
      firstname,
      email,
      phone,
      surl,
      furl,
      hash,
      udf1,
      udf2,
      udf3,
      udf4,
      udf5,
      service_provider: "payu_paisa",
    });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Internal server error" },
      500
    );
  }
}

export async function handlePayuCallback(req: Request, env: Env): Promise<Response> {
  try {
    const formData = await req.formData();
    const txnid = String(formData.get("txnid") || "");
    const status = String(formData.get("status") || "");
    const payuid = String(formData.get("mihpayid") || "");
    const amount = String(formData.get("amount") || "");
    const productinfo = String(formData.get("productinfo") || "");
    const firstname = String(formData.get("firstname") || "");
    const email = String(formData.get("email") || "");
    const phone = String(formData.get("phone") || "");
    const mode = String(formData.get("mode") || "");
    const bank_ref_num = String(formData.get("bank_ref_num") || "");
    const error_Message = String(formData.get("error_Message") || "");
    const udf1 = String(formData.get("udf1") || "");
    const udf2 = String(formData.get("udf2") || "");
    const udf3 = String(formData.get("udf3") || "");
    const udf4 = String(formData.get("udf4") || "");

    const orderId = txnid.replace(/_PREPAY_\d+$/, "");
    const isSarkarPerfumes = udf1 === "sarkarperfumes";
    const isTheSouledStore = udf1 === "thesouledstore" || udf1 === "souledstore";
    const isShophyphen = udf1 === "shophyphen" || udf1 === "hyphen";
    const isWlues = udf1 === "wlues";

    if (status === "success" && orderId) {
      const paymentUpdate: Record<string, unknown> = {
        status: "Paid",
        trackingPhase: "processing",
        trackingStatus: "Processing at Warehouse",
        trackingDetail: "Order processing at warehouse, waiting for being packed.",
        trackingCourier: "Pending Assignment",
        courier: "Pending Assignment",
        awb: "",
        payuId: payuid,
        paymentMode: mode,
        bankRefNum: bank_ref_num,
        amountPaid: Number(amount) || 0,
        paidAt: new Date(),
        updatedAt: new Date(),
      };

      try {
        const existingSnap = await fsGetDoc(`orders/${orderId}`).catch(() => ({
          exists: false,
          data: {} as Record<string, unknown>,
        }));
        await fsSetMerge(`orders/${orderId}`, paymentUpdate);
        let targetUserId = udf2;
        if (!targetUserId && existingSnap.exists && typeof existingSnap.data.userId === "string") {
          targetUserId = existingSnap.data.userId;
        }
        if (targetUserId) {
          await fsSetMerge(`users/${targetUserId}/orders/${orderId}`, paymentUpdate);
        }
        if (existingSnap.exists && typeof existingSnap.data.promoCode === "string") {
          await markWelcomeCodeRedeemed({
            email:
              email ||
              ((existingSnap.data.shippingDetails as Record<string, unknown> | undefined)?.email as string) ||
              "",
            promoCode: existingSnap.data.promoCode,
            orderId,
          });
        }
      } catch (dbErr) {
        console.error("PayU callback Firestore write error:", dbErr);
      }

      if (!isSarkarPerfumes && !isTheSouledStore && !isShophyphen && !isWlues) {
        const isUnderneat = udf1 === "underneat" || udf1 === "underneatbykusha";
        const isNamoNarayana = udf1 === "namonarayanaghee";
        const isInternshipsHub = udf1 === "internshipshub" || udf1 === "internships-hub";
        const isMyInternships =
          udf1 === "myinternships" || udf1 === "myinternships.online" || udf1.startsWith("myinternship");

        const botToken = isUnderneat
          ? env.UNDERNEAT_TG_BOT_TOKEN || env.TELEGRAM_BOT_TOKEN
          : isNamoNarayana
          ? env.NAMONARAYANA_TG_BOT_TOKEN || env.TELEGRAM_BOT_TOKEN
          : env.TELEGRAM_BOT_TOKEN;

        const brandTitle = isMyInternships
          ? "myinternships.online (PayU)"
          : isUnderneat
          ? "Underneat by Kusha"
          : isNamoNarayana
          ? "Namo Narayana A2 Ghee"
          : isInternshipsHub
          ? "InternshipsHub"
          : "Octopus Perfumes";

        const message =
          `✅ *New Order Paid (PayU Callback)*\n\n` +
          `*Brand:* ${brandTitle}\n` +
          `*Order ID:* \`${orderId}\`\n` +
          `*Amount:* ₹${amount}\n` +
          `*Payment ID:* \`${payuid}\`\n` +
          `*Mode:* ${mode} (${bank_ref_num})\n\n` +
          `*Customer Details:*\n` +
          `*Name:* ${firstname}\n` +
          `*Email:* ${email || "N/A"}\n` +
          `*Phone:* ${phone || "N/A"}\n\n` +
          `*Product:* ${productinfo}`;

        await sendTelegramMessage(env, message, botToken);

        if (
          !isUnderneat &&
          !isNamoNarayana &&
          !isInternshipsHub &&
          !isMyInternships
        ) {
          await dispatchVerifiedOrderConfirmation(env, {
            orderId,
            payuEmail: email,
            payuName: firstname,
            amountPaid: amount,
            productInfo: productinfo,
            paymentMode: mode,
            transactionId: payuid || txnid,
            fallbackUserId: udf2,
          });
        }
      }
    }

    const frontendOrigin = env.FRONTEND_ORIGIN || "https://buyoctopusperfume.in";
    let redirectUrlStr = `${frontendOrigin}/checkout/success`;

    if (udf1 === "namonarayanaghee") {
      redirectUrlStr = txnid.toLowerCase().includes("prepay")
        ? "https://www.namonarayanaghee.com/track-order"
        : "https://www.namonarayanaghee.com/checkout/success";
    } else if (udf1 === "underneat" || udf1 === "underneatbykusha") {
      redirectUrlStr = "https://underneatbykusha.in/order-success";
    } else if (udf1 === "internshipshub" || udf1 === "internships-hub") {
      redirectUrlStr = "https://internshipshub.in/payment-success";
    } else if (udf1 === "sarkarperfumes") {
      redirectUrlStr =
        status === "success"
          ? "https://sarkarperfumes.shop/checkout/success"
          : "https://sarkarperfumes.shop/checkout/failure";
    } else if (isTheSouledStore) {
      redirectUrlStr =
        status === "success"
          ? "https://www.thesouledstore.online/checkout/success"
          : "https://www.thesouledstore.online/checkout";
    } else if (isShophyphen) {
      redirectUrlStr =
        status === "success"
          ? "https://shophyphen.in/checkout/success/"
          : "https://shophyphen.in/checkout/";
    } else if (isWlues) {
      if (status === "success") {
        await fetch("https://wlues.shop/api/payu/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: udf2 || orderId, txnid }),
        }).catch(() => {});
      }
      redirectUrlStr =
        status === "success"
          ? "https://wlues.shop/checkout/success"
          : "https://wlues.shop/checkout";
    } else if (
      udf1 === "myinternships" ||
      udf1 === "myinternships.online" ||
      udf1.startsWith("myinternship")
    ) {
      redirectUrlStr = "https://myinternships.online/thank-you";
    }

    const redirectUrl = new URL(redirectUrlStr);
    const resolvedOrderId = (isShophyphen || isWlues) && udf2 ? udf2 : orderId;
    redirectUrl.searchParams.set("id", resolvedOrderId);
    redirectUrl.searchParams.set("order_id", resolvedOrderId);
    redirectUrl.searchParams.set("orderId", resolvedOrderId);
    redirectUrl.searchParams.set("gatewayOrderId", txnid);
    redirectUrl.searchParams.set("txnid", txnid);
    redirectUrl.searchParams.set("payuid", payuid);
    if (payuid) redirectUrl.searchParams.set("payment_id", payuid);
    redirectUrl.searchParams.set("amount", amount);

    if (isTheSouledStore || isShophyphen || isWlues) {
      redirectUrl.searchParams.set("gateway", "payu");
      redirectUrl.searchParams.set("status", status === "success" ? "success" : "failed");
      if (status !== "success") {
        redirectUrl.searchParams.set(
          "payment_error",
          error_Message || "PayU payment was cancelled or failed. Please try again."
        );
      }
    } else {
      redirectUrl.searchParams.set("status", status);
    }
    if (udf3) redirectUrl.searchParams.set("plan", udf3);
    if (udf4) redirectUrl.searchParams.set("from", udf4);
    if (txnid.toLowerCase().includes("prepay")) {
      redirectUrl.searchParams.set("upgradedPrepaid", "true");
    }
    if (error_Message) redirectUrl.searchParams.set("error", error_Message);

    return Response.redirect(redirectUrl.toString(), 302);
  } catch {
    return jsonResponse({ error: "Failed to process callback" }, 500);
  }
}

export async function handlePayuVerify(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json()) as {
      orderId?: string;
      txnid?: string;
      verifyOnly?: boolean;
    };
    const rawOrderId = String(body.orderId || body.txnid || "").trim();
    const baseOrderMatch = rawOrderId.match(/(ORD-\d{13})/);
    const cleanOrderId = baseOrderMatch ? baseOrderMatch[1] : rawOrderId.replace(/_PREPAY_\d+$/, "");
    if (!rawOrderId) {
      return jsonResponse({ success: false, error: "Missing orderId or txnid" }, 400);
    }

    const key = env.PAYU_MERCHANT_KEY;
    const salt = env.PAYU_MERCHANT_SALT;
    if (!key || !salt) {
      return jsonResponse({ success: false, error: "PayU gateway not configured" }, 500);
    }

    const command = "verify_payment";
    const hash = await sha512Hex(`${key}|${command}|${rawOrderId}|${salt}`);

    const params = new URLSearchParams();
    params.append("key", key);
    params.append("command", command);
    params.append("var1", rawOrderId);
    params.append("hash", hash);

    const res = await fetch("https://info.payu.in/merchant/postservice.php?form=2", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    const data = (await res.json()) as {
      status?: number | boolean;
      transaction_details?: Record<string, Record<string, string>>;
    };

    const tx = data?.transaction_details?.[rawOrderId] || data?.transaction_details?.[cleanOrderId];
    const isSuccess =
      (data.status === 1 || data.status === true) &&
      tx &&
      tx.status === "success" &&
      (tx.unmappedstatus === "captured" ||
        tx.unmappedstatus === "success" ||
        !tx.unmappedstatus ||
        tx.field9?.includes("SUCCESS"));

    if (isSuccess && tx) {
      const netPaid = Number(tx.amt || tx.net_amount_debit || 0);
      const grossOrderAmt = Number(tx.transaction_amount || tx.amt || 0);
      const gatewayDiscount = Number(tx.disc || 0);
      const resolvedAmount = Math.max(grossOrderAmt, netPaid + gatewayDiscount, netPaid) || 1;
      const resolvedMode = tx.mode || "UPI";

      if (body.verifyOnly) {
        return jsonResponse({
          success: true,
          orderId: cleanOrderId,
          txnid: rawOrderId,
          paymentId: tx.mihpayid || rawOrderId,
          amount: resolvedAmount,
          netAmountPaid: netPaid || 1,
          gatewayDiscount,
          paymentMode: resolvedMode,
          status: "Paid",
          verifiedOnly: true,
          transaction: tx,
        });
      }

      const rootSnap = await fsGetDoc(`orders/${cleanOrderId}`);
      const existingData = rootSnap.exists ? rootSnap.data : {};
      const wasAlreadyPaid = existingData.status === "Paid";
      const shipping = (existingData.shippingDetails || {}) as Record<string, string | undefined>;
      const customerEmail = shipping.email || tx.email || "";
      const customerName = shipping.name || tx.firstname || "Customer";
      const customerPhone = shipping.phone || tx.phone || "N/A";
      const itemsList = Array.isArray(existingData.items)
        ? (existingData.items as Array<{ title?: string; quantity?: number; isFree?: boolean }>)
        : [];
      const itemsStr =
        itemsList
          .filter((i) => !i.isFree)
          .map((i) => `${i.title || "Perfume"} (${i.quantity || 1})`)
          .join(", ") || "Octopus Perfume Order";

      const paymentUpdate: Record<string, unknown> = {
        status: "Paid",
        trackingPhase: "processing",
        trackingStatus: "Processing at Warehouse",
        trackingDetail: "Order processing at warehouse, waiting for being packed.",
        trackingCourier: "Pending Assignment",
        courier: "Pending Assignment",
        awb: "",
        payuId: tx.mihpayid || "",
        paymentMode: tx.mode || "UPI/Prepaid",
        bankRefNum: tx.bank_ref_num || "",
        amountPaid: Number(tx.amt) || 0,
        paidAt: new Date(),
        updatedAt: new Date(),
      };

      await fsSetMerge(`orders/${cleanOrderId}`, paymentUpdate).catch(() => {});
      if (typeof existingData.userId === "string" && existingData.userId) {
        await fsSetMerge(`users/${existingData.userId}/orders/${cleanOrderId}`, paymentUpdate).catch(
          () => {}
        );
      }
      if (typeof existingData.promoCode === "string") {
        await markWelcomeCodeRedeemed({
          email: customerEmail,
          promoCode: existingData.promoCode,
          orderId: cleanOrderId,
        });
      }

      if (!wasAlreadyPaid) {
        const tgMessage =
          `✅ *New Order Paid & Verified!*\n\n` +
          `*Order ID:* \`${cleanOrderId}\`\n` +
          `*Amount:* ₹${tx.amt}\n` +
          `*Payment ID:* \`${tx.mihpayid || "Verified"}\`\n` +
          `*Mode:* ${tx.mode || "Online"} (${tx.bank_ref_num || "PayU"})\n\n` +
          `*Customer Details:*\n` +
          `*Name:* ${customerName}\n` +
          `*Email:* ${customerEmail || "N/A"}\n` +
          `*Phone:* ${customerPhone}\n\n` +
          `*Product Details:*\n` +
          `${itemsStr}`;
        await sendTelegramMessage(env, tgMessage);
      }

      const emailDispatch = await dispatchVerifiedOrderConfirmation(env, {
        orderId: cleanOrderId,
        payuEmail: customerEmail,
        payuName: customerName,
        amountPaid: Number(tx.amt) || Number(existingData.amountPaid) || 0,
        productInfo: itemsStr,
        paymentMode: tx.mode || "UPI/Prepaid",
        transactionId: tx.mihpayid || cleanOrderId,
        fallbackUserId: typeof existingData.userId === "string" ? existingData.userId : "",
      });

      return jsonResponse({
        success: true,
        status: "Paid",
        emailDispatched: emailDispatch.sent,
        transaction: {
          payuId: tx.mihpayid || "",
          amount: Number(tx.amt) || 0,
          mode: tx.mode || "Prepaid",
          bankRefNum: tx.bank_ref_num || "",
          email: customerEmail,
          firstname: customerName,
        },
        order: {
          total: existingData.total || existingData.amountPaid || Number(tx.amt) || 0,
          amountPaid: existingData.amountPaid || Number(tx.amt) || 0,
          subtotal: existingData.subtotal,
          discountAmount: existingData.discountAmount || 0,
          shippingFee: existingData.shippingFee || 0,
          promoCode: existingData.promoCode || null,
          deliveryMethod: existingData.deliveryMethod || "Standard Express Delivery",
          bankRefNum: existingData.bankRefNum || tx.bank_ref_num || "",
          confirmationEmailSent: existingData.confirmationEmailSent === true || emailDispatch.sent,
          shippingDetails: existingData.shippingDetails || null,
          items: existingData.items || null,
        },
      });
    }

    return jsonResponse({
      success: false,
      status: tx?.status || "unverified",
      error: "Transaction not confirmed by PayU yet",
    });
  } catch (err) {
    return jsonResponse(
      { success: false, error: err instanceof Error ? err.message : "Verify failed" },
      500
    );
  }
}

export async function handlePayuRedirect(req: Request, env: Env): Promise<Response> {
  try {
    const formData = await req.formData();
    const txnid = String(formData.get("txnid") || "");
    const status = String(formData.get("status") || "");
    const frontendOrigin = env.FRONTEND_ORIGIN || "https://buyoctopusperfume.in";
    const url = new URL(`${frontendOrigin}/checkout/success`);
    url.searchParams.set("order_id", txnid);
    url.searchParams.set("status", status);
    return Response.redirect(url.toString(), 302);
  } catch {
    return new Response("Redirect error", { status: 400, headers: CORS_HEADERS });
  }
}
