import { NextResponse } from "next/server";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { sendBulkOrderConfirmation } from "@/lib/brevo";
import { formatISTDate, sendTelegramMessage } from "@/lib/telegram";

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function escapeTelegramMarkdown(value: string): string {
  return value.replace(/([_*`[\]])/g, "\\$1");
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

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
    }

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
      return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (!phone || phone.replace(/\D/g, "").length < 8) {
      return NextResponse.json({ error: "Please enter a valid phone / WhatsApp number." }, { status: 400 });
    }
    if (!preferredBrands || preferredBrands.length < 3) {
      return NextResponse.json({ error: "Please specify preferred brands or fragrances." }, { status: 400 });
    }
    if (!cityStatePincode || cityStatePincode.length < 3) {
      return NextResponse.json({ error: "Please enter delivery city, state, and pincode." }, { status: 400 });
    }

    const now = new Date();
    const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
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
      await setDoc(doc(db, "bulk_orders", quoteId), record);
      firestoreSaved = true;
    } catch (fsErr) {
      console.error("[Bulk Order API] Firestore write failed:", fsErr);
    }

    const emailRes = await sendBulkOrderConfirmation({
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
      `*Quote ID:* ${escapeTelegramMarkdown(quoteId)}`,
      `*Name:* ${escapeTelegramMarkdown(name)}`,
      `*Email:* ${escapeTelegramMarkdown(email)}`,
      `*Phone / WhatsApp:* ${escapeTelegramMarkdown(phone)}`,
      company ? `*Company / Event:* ${escapeTelegramMarkdown(company)}` : null,
      gstin ? `*GSTIN:* ${escapeTelegramMarkdown(gstin)}` : null,
      `*Purpose:* ${escapeTelegramMarkdown(purpose)}`,
      `*Quantity:* ${exactQuantity} units (${escapeTelegramMarkdown(quantityTier)})`,
      `*Format:* ${escapeTelegramMarkdown(bottleFormat)}`,
      `*Budget:* ${escapeTelegramMarkdown(budgetPerUnit)}`,
      `*Brands / Perfumes:* ${escapeTelegramMarkdown(preferredBrands)}`,
      `*Location:* ${escapeTelegramMarkdown(cityStatePincode)}`,
      deliveryDate ? `*Target Date:* ${escapeTelegramMarkdown(deliveryDate)}` : null,
      `*Multi-Address Dispatch:* ${multiAddressDispatch ? "Yes" : "No"}`,
      giftCustomization ? `*Packaging / Freebies Notes:* ${escapeTelegramMarkdown(giftCustomization)}` : null,
      "",
      `*Unlocked Perks:* ${escapeTelegramMarkdown(unlockedPerks)}`,
      `*Time (IST):* ${escapeTelegramMarkdown(istTimestamp)}`,
      `*Firestore:* ${firestoreSaved ? "Saved" : "Failed"} | *Brevo Mail:* ${emailRes.success ? "Sent" : "Failed"}`,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");

    const telegramSent = await sendTelegramMessage(telegramLines);

    return NextResponse.json({
      ok: true,
      success: true,
      quoteId,
      unlockedPerks,
      bulkEmail: "bulkorders@buyoctopusperfume.in",
      firestoreSaved,
      telegramSent,
      confirmationEmailSent: Boolean(emailRes.success),
    });
  } catch (err) {
    console.error("[Bulk Order API] Unexpected error:", err);
    return NextResponse.json(
      { error: "Unable to process your bulk quote request right now. Please email bulkorders@buyoctopusperfume.in." },
      { status: 500 }
    );
  }
}
