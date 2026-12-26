import type { Env } from "../types";
import { computeOrderTracking, fsGetDoc, fsRunQuery, fsSetMerge } from "../firestore";
import {
  dispatchBulkOrderConfirmation,
  formatISTDate,
  jsonResponse,
  parseRequestDevice,
  sendTelegramMessage,
} from "../utils";

function maskPhone(phone?: string): string {
  if (!phone) return "";
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length >= 10) {
    return cleaned.slice(0, 2) + "******" + cleaned.slice(-2);
  }
  return "****";
}

function maskName(name?: string): string {
  if (!name) return "Valued Patron";
  const parts = name.trim().split(" ");
  if (parts.length > 1) {
    return `${parts[0]} ${parts[parts.length - 1][0]}.`;
  }
  return parts[0];
}

export async function handleTrack(req: Request, env: Env): Promise<Response> {
  try {
    const url = new URL(req.url);
    const rawQuery = (
      url.searchParams.get("q") ||
      url.searchParams.get("orderId") ||
      url.searchParams.get("awb") ||
      ""
    ).trim();

    if (!rawQuery) {
      return jsonResponse(
        { success: false, error: "Please enter an Order ID or AWB Tracking Number" },
        400
      );
    }

    const cleanQuery = rawQuery.toUpperCase();
    let orderPath = `orders/${cleanQuery}`;
    let orderSnap = await fsGetDoc(orderPath);
    if (!orderSnap.exists && !cleanQuery.startsWith("ORD-")) {
      orderPath = `orders/ORD-${cleanQuery}`;
      orderSnap = await fsGetDoc(orderPath);
    }

    let orderIdResolved = orderPath.split("/").pop() || cleanQuery;
    let data = orderSnap.data;

    if (!orderSnap.exists) {
      try {
        const groupMatches = await fsRunQuery("", {
          from: [{ collectionId: "orders", allDescendants: true }],
          where: {
            fieldFilter: {
              field: { fieldPath: "orderId" },
              op: "IN",
              value: {
                arrayValue: {
                  values: [
                    { stringValue: cleanQuery },
                    { stringValue: `ORD-${cleanQuery}` },
                  ],
                },
              },
            },
          },
          limit: 1,
        });
        if (groupMatches.length > 0) {
          orderPath = groupMatches[0].docPath;
          orderIdResolved = groupMatches[0].id;
          data = groupMatches[0].data;
          orderSnap = { exists: true, data };
        }
      } catch (err) {
        console.warn("Subcollection order search warning:", err);
      }
    }

    if (orderSnap.exists) {
      const createdDateObj = new Date(
        typeof data.createdAt === "string" || typeof data.createdAt === "number"
          ? data.createdAt
          : Date.now()
      );
      const tracking = computeOrderTracking(createdDateObj);

      const isUnpaidPending =
        String(data.status || "").toLowerCase() === "pending_payment" ||
        (data.amountPaid !== undefined && Number(data.amountPaid) <= 0 && !data.paidAt && !data.payuId && !data.mihpayid && !data.razorpayPaymentId);

      if (
        !isUnpaidPending &&
        (data.trackingPhase !== tracking.phase ||
          data.trackingStatus !== tracking.status ||
          data.trackingDetail !== tracking.statusDetail)
      ) {
        await fsSetMerge(orderPath, {
          status: tracking.status,
          trackingPhase: tracking.phase,
          trackingStatus: tracking.status,
          trackingDetail: tracking.statusDetail,
          trackingCourier: tracking.courier,
          courier: tracking.courier,
          awb: "",
          trackingUrl: "",
        }).catch(() => {});
      }

      const shipping = ((data.shippingDetails || data.shipping || {}) as Record<
        string,
        string | undefined
      >);

      return jsonResponse({
        success: true,
        order: {
          orderId: orderIdResolved,
          customerName: maskName(shipping.name || String(data.customerName || "")),
          mobile: maskPhone(shipping.phone || String(data.customerPhone || "")),
          city: shipping.city || "India",
          state: shipping.state || "",
          pincode: shipping.zip || shipping.pincode || "",
          items: Array.isArray(data.items)
            ? data.items.map((item: unknown) => {
                const it = (item || {}) as Record<string, unknown>;
                return {
                  title: it.title || it.name || "Signature Eau De Parfum",
                  quantity: it.quantity || 1,
                  price: it.price || 0,
                  image: it.image,
                };
              })
            : [],
          total: Number(data.total || data.amountPaid || 0),
          paymentMethod: data.paymentMode || "Prepaid Online",
          createdAt: createdDateObj.toISOString(),
          courier: tracking.courier,
          awb: tracking.awb,
          status: tracking.status,
          statusDetail: tracking.statusDetail,
          stepIndex: tracking.stepIndex,
          phase: tracking.phase,
          edd: tracking.edd,
          trackingUrl: tracking.trackingUrl,
          refundNote: tracking.refundNote,
        },
      });
    }

    void env;
    return jsonResponse(
      {
        success: false,
        error: `No shipment found for reference "${rawQuery}". Please verify your Order ID (e.g. ORD-1793902511615) or contact our concierge desk at support@buyoctopusperfume.in.`,
      },
      404
    );
  } catch (err) {
    return jsonResponse(
      {
        success: false,
        error:
          err instanceof Error
            ? err.message
            : "Unable to retrieve tracking details at this time",
      },
      500
    );
  }
}

const ALLOWED_TOPICS = new Set([
  "Order Status & Tracking",
  "Exchange (Damaged / Faulty Item)",
  "Product Authenticity & Batch Inquiry",
  "Bulk / Gifting Order",
  "Payment / Technical Issue",
  "Other General Inquiry",
]);

function cleanText(val: unknown, maxLen = 1000): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function escapeMarkdown(str: string): string {
  return str.replace(/([_*`[\]])/g, "\\$1");
}

export async function handleContact(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const name = cleanText(body.name, 120);
    const email = cleanText(body.email, 180);
    const phone = cleanText(body.phone, 30);
    const orderId = cleanText(body.orderId, 60);
    const rawTopic = cleanText(body.topic, 80);
    const topic = ALLOWED_TOPICS.has(rawTopic) ? rawTopic : "Other General Inquiry";
    const message = cleanText(body.message, 2500);
    const acknowledgedPolicy = Boolean(body.acknowledgedPolicy);

    if (!name || name.length < 2) {
      return jsonResponse({ error: "Please enter your full name." }, 400);
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: "Please enter a valid email address." }, 400);
    }
    if (!phone || phone.replace(/\D/g, "").length < 8) {
      return jsonResponse({ error: "Please enter a valid phone / WhatsApp number." }, 400);
    }
    if (!message || message.length < 10) {
      return jsonResponse({ error: "Please enter your message (at least 10 characters)." }, 400);
    }
    if (!acknowledgedPolicy) {
      return jsonResponse(
        {
          error:
            "Please acknowledge the store sourcing, no-refunds, and dispute policies before submitting.",
        },
        400
      );
    }

    const now = new Date();
    const randomSuffix = crypto.randomUUID().slice(0, 4).toUpperCase();
    const ticketId = `INQ-${now.getTime().toString().slice(-6)}-${randomSuffix}`;
    const createdAtIso = now.toISOString();
    const istTimestamp = formatISTDate(now);

    const inquiryRecord = {
      ticketId,
      name,
      email,
      phone,
      orderId: orderId || null,
      topic,
      message,
      acknowledgedPolicy: true,
      status: "open",
      source: "website_contact_form",
      createdAt: createdAtIso,
      createdAtIST: istTimestamp,
    };

    let firestoreSaved = false;
    try {
      await fsSetMerge(`contact_inquiries/${ticketId}`, inquiryRecord);
      firestoreSaved = true;
    } catch (fsErr) {
      console.error("Contact Firestore write error:", fsErr);
    }

    const telegramLines = [
      "📩 *New Contact Form Inquiry*",
      "",
      `*Ticket:* ${escapeMarkdown(ticketId)}`,
      `*Topic:* ${escapeMarkdown(topic)}`,
      `*Name:* ${escapeMarkdown(name)}`,
      `*Email:* ${escapeMarkdown(email)}`,
      `*Phone:* ${escapeMarkdown(phone)}`,
      orderId ? `*Order ID:* ${escapeMarkdown(orderId)}` : null,
      "",
      "*Message:*",
      escapeMarkdown(message),
      "",
      `*Time (IST):* ${escapeMarkdown(istTimestamp)}`,
      `*Firestore:* ${firestoreSaved ? "Saved" : "Failed"}`,
    ]
      .filter((l): l is string => l !== null)
      .join("\n");

    const telegramSent = await sendTelegramMessage(env, telegramLines);

    return jsonResponse({
      ok: true,
      success: true,
      ticketId,
      firestoreSaved,
      telegramSent,
      message: `Inquiry logged under reference ${ticketId}. Our concierge team will respond at ${email}.`,
    });
  } catch {
    return jsonResponse(
      { error: "Unable to process your inquiry right now. Please email hello@buyoctopusperfume.in." },
      500
    );
  }
}

export async function handleNewsletter(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json()) as { email?: string };
    const email = String(body.email || "").trim().toLowerCase();

    if (!email || !email.includes("@")) {
      return jsonResponse({ error: "Please provide a valid email address" }, 400);
    }
    if (!env.BREVO_API_KEY) {
      return jsonResponse({ error: "Newsletter integration missing configuration" }, 500);
    }

    const res = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "api-key": env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        email,
        updateEnabled: true,
        attributes: {
          SOURCE: "Octopus Perfumes Footer Newsletter",
        },
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { message?: string };
    if (res.ok || res.status === 204 || data.message?.includes("Contact already exist")) {
      return jsonResponse({
        success: true,
        message: "Welcome to Octopus Perfumes Insider Circle!",
      });
    }

    return jsonResponse(
      { error: data.message || "Unable to subscribe right now." },
      400
    );
  } catch {
    return jsonResponse({ error: "Internal Server Error" }, 500);
  }
}

export async function handleCartEvent(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const sessionId = String(body.sessionId || "").trim();
    const items = Array.isArray(body.items) ? body.items : [];
    const lastAddedItem = body.lastAddedItem as
      | { title?: string; variantTitle?: string; price?: number }
      | undefined;
    const subtotal = Number(body.subtotal || 0);
    const totalItems = Number(body.totalItems || 0);
    const clientInfo =
      typeof body.clientInfo === "object" && body.clientInfo
        ? (body.clientInfo as Record<string, unknown>)
        : undefined;
    const action = String(body.action || "");

    if (!sessionId) {
      return jsonResponse({ error: "Missing sessionId" }, 400);
    }

    const deviceInfo = parseRequestDevice(req, clientInfo);
    const timeIST = formatISTDate();

    const fsPromise = fsSetMerge(`cart_sessions/${sessionId}`, {
      sessionId,
      items,
      totalItems,
      subtotal,
      lastAddedItem: lastAddedItem || null,
      deviceInfo,
      status: "browsing",
      updatedAt: new Date().toISOString(),
    }).catch(() => {});

    let tgPromise: Promise<unknown> = Promise.resolve();
    if (action === "add_to_cart" && lastAddedItem) {
      const itemsListText = items
        .slice(0, 6)
        .map(
          (i: { title?: string; variantTitle?: string; quantity?: number; price?: number }) =>
            `  - ${i.title || "Perfume"}${i.variantTitle ? ` (${i.variantTitle})` : ""} x${i.quantity || 1}`
        )
        .join("\n");

      const msg =
        `🟡 *Bag Activity (Item Added)*\n\n` +
        `✨ *Added:* ${lastAddedItem.title || "Perfume"}${lastAddedItem.variantTitle ? ` (${lastAddedItem.variantTitle})` : ""} - ₹${Number(lastAddedItem.price || 0).toLocaleString("en-IN")}\n` +
        `🛍 *Current Bag:* ${totalItems} item(s) • Subtotal ₹${subtotal.toLocaleString("en-IN")}\n` +
        `${itemsListText}\n\n` +
        `📱 *Device:* ${deviceInfo.deviceDisplay}\n` +
        `🌐 *IP:* \`${deviceInfo.ip}\`\n` +
        `📍 *Location:* ${deviceInfo.locationDisplay}\n` +
        `⏱ *Time:* ${timeIST}`;

      tgPromise = sendTelegramMessage(env, msg);
    }

    await Promise.all([fsPromise, tgPromise]);
    return jsonResponse({ ok: true });
  } catch {
    return jsonResponse({ ok: false });
  }
}

export async function handleOneSignalWelcome(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json()) as { subscriptionId?: string };
    if (!body.subscriptionId) {
      return jsonResponse({ error: "Missing subscriptionId" }, 400);
    }
    if (!env.ONESIGNAL_API_KEY) {
      return jsonResponse({ error: "OneSignal not configured" }, 500);
    }

    const res = await fetch("https://onesignal.com/api/v1/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        Authorization: `Basic ${env.ONESIGNAL_API_KEY}`,
      },
      body: JSON.stringify({
        app_id: "112b9c69-6c71-44be-8b41-6b47147772ae",
        include_subscription_ids: [body.subscriptionId],
        headings: { en: "Unlock 5% OFF on ₹5,000+ Orders" },
        contents: {
          en: "Use code OCTOPUS5 at checkout on minimum orders of ₹5,000 + free Naseem Aqua 10ml decant!",
        },
        url: "https://buyoctopusperfume.in",
      }),
    });
    const data = await res.json().catch(() => ({}));
    return jsonResponse({ success: true, data });
  } catch {
    return jsonResponse({ error: "Failed to send notification" }, 500);
  }
}

function getBulkTierPerks(exactQty: number): string {
  if (exactQty >= 100) {
    return "Up to 35% Wholesale Discount + Dedicated Account Manager + Complimentary Tester Sample Box + Bonus Freebie Bottles + Split Multi-Pin Dispatch + ITC GST Invoice";
  }
  if (exactQty >= 25) {
    return "20% - 28% Bulk Discount + Free Gift Wrapping/Cards + 2 Bonus Fragrance Miniatures per 25 bottles + Free Naseem Aqua 10ml Decant per bottle + GST Invoice";
  }
  return "12% - 18% Bulk Discount + 1 Free Naseem Aqua 10ml Decant per bottle + Priority Express Shipping + GST Invoice";
}

export async function handleBulkOrder(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const name = cleanText(body.name, 120);
    const email = cleanText(body.email, 180).toLowerCase();
    const phone = cleanText(body.phone, 30);
    const company = cleanText(body.company, 160);
    const gstin = cleanText(body.gstin, 30).toUpperCase();
    const purpose = cleanText(body.purpose, 120) || "Corporate Gifting & Employee Rewards";
    const quantityTier = cleanText(body.quantityTier, 60) || "10 - 24 Bottles";
    const exactQuantity = Math.max(10, Math.min(50000, Math.round(Number(body.exactQuantity) || 10)));
    const budgetPerUnit = cleanText(body.budgetPerUnit, 80) || "₹1,500 - ₹3,000 / bottle";
    const bottleFormat = cleanText(body.bottleFormat, 80) || "Full 50ml - 100ml Retail Boxes";
    const preferredBrands = cleanText(body.preferredBrands, 600);
    const deliveryDate = cleanText(body.deliveryDate, 60);
    const cityStatePincode = cleanText(body.cityStatePincode, 180);
    const multiAddressDispatch = Boolean(body.multiAddressDispatch);
    const giftCustomization = cleanText(body.giftCustomization, 2000);

    if (!name || name.length < 2) {
      return jsonResponse({ error: "Please enter your full name." }, 400);
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: "Please enter a valid email address." }, 400);
    }
    if (!phone || phone.replace(/\D/g, "").length < 8) {
      return jsonResponse({ error: "Please enter a valid phone / WhatsApp number." }, 400);
    }
    if (!preferredBrands || preferredBrands.length < 3) {
      return jsonResponse({ error: "Please tell us which brands, perfumes, or scent profiles you want." }, 400);
    }
    if (!cityStatePincode || cityStatePincode.length < 3) {
      return jsonResponse({ error: "Please enter delivery city, state, and pincode." }, 400);
    }

    const now = new Date();
    const randomSuffix = crypto.randomUUID().slice(0, 4).toUpperCase();
    const quoteId = `BLK-${now.getTime().toString().slice(-6)}-${randomSuffix}`;
    const istTimestamp = formatISTDate(now);
    const unlockedPerks = getBulkTierPerks(exactQuantity);

    const record = {
      quoteId,
      name,
      email,
      phone,
      company: company || null,
      gstin: gstin || null,
      purpose,
      quantityTier,
      exactQuantity,
      budgetPerUnit,
      bottleFormat,
      preferredBrands,
      deliveryDate: deliveryDate || null,
      cityStatePincode,
      multiAddressDispatch,
      giftCustomization: giftCustomization || null,
      unlockedPerks,
      status: "new_bulk_lead",
      source: "website_bulk_order_form",
      createdAt: now.toISOString(),
      createdAtIST: istTimestamp,
    };

    let firestoreSaved = false;
    try {
      await fsSetMerge(`bulk_orders/${quoteId}`, record);
      firestoreSaved = true;
    } catch (fsErr) {
      console.error("Bulk order Firestore write error:", fsErr);
    }

    const emailResult = await dispatchBulkOrderConfirmation(env, {
      quoteId,
      name,
      email,
      phone,
      company,
      gstin,
      purpose,
      quantityTier,
      exactQuantity,
      budgetPerUnit,
      bottleFormat,
      preferredBrands,
      deliveryDate,
      cityStatePincode,
      multiAddressDispatch,
      giftCustomization,
      unlockedPerks,
    });

    const telegramLines = [
      "📦 *NEW BULK / WHOLESALE ORDER INQUIRY*",
      "",
      `*Quote ID:* ${escapeMarkdown(quoteId)}`,
      `*Name:* ${escapeMarkdown(name)}`,
      `*Email:* ${escapeMarkdown(email)}`,
      `*Phone / WhatsApp:* ${escapeMarkdown(phone)}`,
      company ? `*Company / Event:* ${escapeMarkdown(company)}` : null,
      gstin ? `*GSTIN:* ${escapeMarkdown(gstin)}` : null,
      `*Purpose:* ${escapeMarkdown(purpose)}`,
      `*Quantity:* ${exactQuantity} units (${escapeMarkdown(quantityTier)})`,
      `*Format:* ${escapeMarkdown(bottleFormat)}`,
      `*Budget:* ${escapeMarkdown(budgetPerUnit)}`,
      `*Brands / Perfumes:* ${escapeMarkdown(preferredBrands)}`,
      `*Location:* ${escapeMarkdown(cityStatePincode)}`,
      deliveryDate ? `*Target Date:* ${escapeMarkdown(deliveryDate)}` : null,
      `*Multi-Address Dispatch:* ${multiAddressDispatch ? "Yes" : "No"}`,
      giftCustomization ? `*Packaging / Freebies Notes:* ${escapeMarkdown(giftCustomization)}` : null,
      "",
      `*Unlocked Perks:* ${escapeMarkdown(unlockedPerks)}`,
      `*Time (IST):* ${escapeMarkdown(istTimestamp)}`,
      `*Firestore:* ${firestoreSaved ? "Saved" : "Failed"} | *Brevo Mail:* ${emailResult.sent ? "Sent" : emailResult.reason || "Failed"}`,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");

    const telegramSent = await sendTelegramMessage(env, telegramLines);

    return jsonResponse({
      ok: true,
      success: true,
      quoteId,
      unlockedPerks,
      bulkEmail: "bulkorders@buyoctopusperfume.in",
      firestoreSaved,
      telegramSent,
      confirmationEmailSent: emailResult.sent,
    });
  } catch (err) {
    console.error("Bulk order error:", err);
    return jsonResponse(
      { error: "Unable to process your bulk quote request right now. Please email bulkorders@buyoctopusperfume.in." },
      500
    );
  }
}
