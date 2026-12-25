import { NextResponse } from "next/server";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { parseRequestDevice } from "@/lib/device-info";
import { saveCartSessionQuotaOptimized } from "@/lib/cart-session";
import { sendTelegramMessage, formatISTDate } from "@/lib/telegram";
import {
  getRazorpayCredentials,
  razorpayRequest,
  type RazorpayOrderEntity,
} from "@/lib/razorpay";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orderId = String(body.orderId || body.txnid || `ORD-${Date.now()}`).trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
    const name = String(body.name || body.firstname || "Customer").trim() || "Customer";
    const storefront = String(body.storefront || "octopusperfumes").trim();
    const skipExternalNotify = Boolean(body.skipExternalNotify);
    const productinfo = String(body.productinfo || body.cartSummary || `${storefront} Order`).trim();
    const userId = String(body.userId || "").trim();
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    const shipping = (body.shipping || {}) as {
      address?: string;
      city?: string;
      state?: string;
      pincode?: string;
    };
    const items = Array.isArray(body.items) ? body.items : [];

    const rawAmount = Number(body.amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      return NextResponse.json({ error: "Invalid order amount" }, { status: 400 });
    }

    const isAdmin = [
      "littlecodr@gmail.com",
      "hello@buyoctopusperfume.in",
      "support@buyoctopusperfume.in",
    ].includes(email.toLowerCase());
    const payableInr = isAdmin ? 1 : rawAmount;
    const amountPaise = Math.max(100, Math.round(payableInr * 100));

    const { keyId } = getRazorpayCredentials();

    const rzpOrder = await razorpayRequest<RazorpayOrderEntity>("/orders", {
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

    const deviceInfo = parseRequestDevice(req, body.clientInfo);

    // Attach razorpayOrderId to Firestore order for lookup / webhook correlation
    if (!skipExternalNotify) {
      try {
        await setDoc(
          doc(db, "orders", orderId),
          {
            razorpayOrderId: rzpOrder.id,
            paymentMethod: "razorpay",
            updatedAt: new Date(),
          },
          { merge: true }
        );
        if (userId && !userId.startsWith("guest_")) {
          await setDoc(
            doc(db, "users", userId, "orders", orderId),
            {
              razorpayOrderId: rzpOrder.id,
              paymentMethod: "razorpay",
              updatedAt: new Date(),
            },
            { merge: true }
          );
        }
      } catch (dbErr) {
        console.error("Failed to attach razorpayOrderId in Firestore:", dbErr);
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

      sendTelegramMessage(tgMessage).catch((err) =>
        console.error("Razorpay TG initiate alert error:", err)
      );
    }

    if (sessionId) {
      saveCartSessionQuotaOptimized(
        {
          sessionId,
          items,
          totalItems: items.reduce(
            (acc: number, i: { quantity?: number }) => acc + (i.quantity || 1),
            0
          ),
          subtotal: payableInr,
          deviceInfo,
          status: "payment_initiated",
          orderId,
          customer: {
            name,
            phone,
            email,
            city: shipping.city,
            state: shipping.state,
            pincode: shipping.pincode,
          },
        },
        true
      ).catch((err) => console.error("Firestore cart session update error:", err));
    }

    return NextResponse.json({
      key: keyId,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      orderId,
    });
  } catch (error: unknown) {
    console.error("Razorpay create-order error:", error);
    const msg = error instanceof Error ? error.message : "Unable to initialize Razorpay order";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
