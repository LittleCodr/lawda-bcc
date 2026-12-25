import { NextResponse } from "next/server";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { sendTelegramMessage, formatISTDate } from "@/lib/telegram";

const ALLOWED_TOPICS = new Set([
  "Order Status & Sourcing Timeline",
  "Damaged / Faulty Item Exchange",
  "Product Authenticity & Fragrance Inquiry",
  "Corporate / Bulk Gifting",
  "Other General Inquiry",
]);

function escapeTelegramMarkdown(value: string): string {
  return value.replace(/([_*`[\]])/g, "\\$1");
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const name = cleanText((body as Record<string, unknown>).name, 100);
    const email = cleanText((body as Record<string, unknown>).email, 160).toLowerCase();
    const phone = cleanText((body as Record<string, unknown>).phone, 30);
    const orderId = cleanText((body as Record<string, unknown>).orderId, 60);
    const rawTopic = cleanText((body as Record<string, unknown>).topic, 80);
    const topic = ALLOWED_TOPICS.has(rawTopic) ? rawTopic : "Other General Inquiry";
    const message = cleanText((body as Record<string, unknown>).message, 2500);
    const acknowledgedPolicy = Boolean((body as Record<string, unknown>).acknowledgedPolicy);

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!phone || phone.replace(/\D/g, "").length < 8) {
      return NextResponse.json(
        { error: "Please enter a valid phone / WhatsApp number." },
        { status: 400 }
      );
    }

    if (!message || message.length < 10) {
      return NextResponse.json(
        { error: "Please enter your message (at least 10 characters)." },
        { status: 400 }
      );
    }

    if (!acknowledgedPolicy) {
      return NextResponse.json(
        {
          error:
            "Please acknowledge the store sourcing, no-refunds, and dispute policies before submitting.",
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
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
      await setDoc(doc(db, "contact_inquiries", ticketId), inquiryRecord);
      firestoreSaved = true;
    } catch (fsErr) {
      console.error("[Contact API] Firestore write failed:", fsErr);
    }

    const telegramLines = [
      "📩 *New Contact Form Inquiry*",
      "",
      `*Ticket:* ${escapeTelegramMarkdown(ticketId)}`,
      `*Topic:* ${escapeTelegramMarkdown(topic)}`,
      `*Name:* ${escapeTelegramMarkdown(name)}`,
      `*Email:* ${escapeTelegramMarkdown(email)}`,
      `*Phone:* ${escapeTelegramMarkdown(phone)}`,
      orderId ? `*Order ID:* ${escapeTelegramMarkdown(orderId)}` : null,
      `*Policy Acknowledged:* Yes`,
      `*Firestore Logged:* ${firestoreSaved ? "Yes" : "Failed"}`,
      `*Time (IST):* ${escapeTelegramMarkdown(istTimestamp)}`,
      "",
      "*Message:*",
      escapeTelegramMarkdown(message),
    ].filter((line): line is string => line !== null);

    const telegramSent = await sendTelegramMessage(telegramLines.join("\n"));

    if (!firestoreSaved && !telegramSent) {
      return NextResponse.json(
        {
          error:
            "We could not record your inquiry right now. Please email us directly at hello@buyoctopusperfume.in.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        ticketId,
        firestoreSaved,
        telegramSent,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Contact API] Unexpected error:", err);
    return NextResponse.json(
      { error: "Unable to submit your inquiry right now. Please try again shortly." },
      { status: 500 }
    );
  }
}
