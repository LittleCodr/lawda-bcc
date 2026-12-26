import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const envPath = path.join(rootDir, ".env.local");
let apiKey = process.env.BREVO_API_KEY;

if (!apiKey && fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    if (line.trim().startsWith("BREVO_API_KEY=")) {
      apiKey = line.split("=")[1].trim().replace(/^["']|["']$/g, "");
      break;
    }
  }
}

if (!apiKey) {
  console.error("❌ BREVO_API_KEY is not defined!");
  process.exit(1);
}

async function sendBrevoEmail({ sender, to, bcc, replyTo, subject, htmlContent, textContent, headers }) {
  const payload = {
    sender: sender || { name: "Mayank Agrawal | Octopus Perfumes Concierge", email: "orders@buyoctopusperfume.in" },
    to,
    replyTo: replyTo || { name: "Octopus Perfumes Support", email: "support@buyoctopusperfume.in" },
    subject,
    htmlContent,
    textContent,
  };

  if (bcc && bcc.length > 0) {
    payload.bcc = bcc;
  }
  if (headers) {
    payload.headers = headers;
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(`Brevo API Error (${response.status}): ${JSON.stringify(data)}`);
  }
  return data;
}

// --------------------------------------------------------------------------
// 1. CUSTOMER DETAILS & ORDER METADATA
// --------------------------------------------------------------------------
const orderId = "ORD-1795862269294";
const customerFullName = "Arnav Jasrotia";
const customerFirstName = "Arnav";
const customerEmail = "alcatrazbest00@gmail.com";
const customerPhone = "7439254731";
const firebaseUid = "zU5jPpf20GQ7k2vRjTNnFXI7lrT2";

const productTitle = "Emporio Armani Stronger With You Intensely Eau de Parfum for Men";
const productSize = "100ml";
const basePrice = "₹7,098";
const courtesyCode = "VIP500";
const discountedPrice = "₹6,598";
const attemptedAmount = "₹6,744.00";
const earlierAttemptAmount = "₹6,642";
const productUrl = "https://buyoctopusperfume.in/products/emporio-armani-stronger-with-you-intensely";
const checkoutUrl = `https://buyoctopusperfume.in/checkout?coupon=${courtesyCode}`;
const productImg = "https://cdn.shopify.com/s/files/1/0572/8183/9279/files/9Untitleddesign_e4e063ee-d82a-4cf9-97d7-28584e4ba4d2.png?v=1723802585";

// Transactional, personal subject line optimized for Primary Inbox placement
const customerSubject = `Regarding your order #${orderId} - Emporio Armani Stronger With You Intensely`;

const customerHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#222222;background-color:#ffffff;line-height:1.65;font-size:15px;">
  <div style="max-width:580px;margin:0 auto;">

    <!-- Minimalist Header -->
    <div style="padding-bottom:14px;margin-bottom:22px;border-bottom:2px solid #141210;">
      <span style="font-weight:700;font-size:14px;letter-spacing:1.5px;color:#141210;text-transform:uppercase;">OCTOPUS PERFUMES</span>
      <span style="float:right;font-size:12px;color:#777777;">Ref #${orderId}</span>
    </div>

    <p style="margin:0 0 16px 0;">Hi ${customerFirstName},</p>

    <p style="margin:0 0 16px 0;">
      I was reviewing our checkout logs just now and noticed that your recent order attempt for <strong>${productTitle} (${productSize})</strong> did not go through because your issuing bank declined the MasterCard Debit Card ending in <strong>7439</strong> (<em>bank security / online-spend restriction</em>).
    </p>

    <!-- Peace of Mind -->
    <div style="background-color:#f4f9f5;border:1px solid #c8e6c9;border-left:4px solid #2e7d32;border-radius:6px;padding:14px 16px;margin:18px 0;font-size:13.5px;color:#1b5e20;line-height:1.55;">
      <strong>No amount was debited:</strong> Because the card authorization was declined at your bank's end before settlement, no funds were charged to our gateway.
    </div>

    <p style="margin:0 0 16px 0;">
      Since this bottle is a fast-moving 100ml batch, I have kept your sealed unit reserved in our dispatch queue for the next 24 hours along with your complimentary <strong>7ML Paradox EDP Pocket Tester</strong>.
    </p>

    <p style="margin:0 0 18px 0;">
      To make retrying effortless (and help cover the inconvenience of the card decline), I have also unlocked a private courtesy code for you:
    </p>

    <!-- Courtesy Code Card -->
    <div style="border:1.5px dashed #9A7953;border-radius:10px;padding:18px;margin:20px 0;background-color:#faf9f6;text-align:center;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#9A7953;margin-bottom:6px;">
        Private Order Recovery Code
      </div>
      <div style="font-size:22px;font-weight:800;letter-spacing:2.5px;color:#141210;font-family:monospace;background:#ffffff;display:inline-block;padding:7px 22px;border-radius:6px;border:1px solid #e8e6e1;margin-bottom:8px;">
        ${courtesyCode}
      </div>
      <div style="font-size:13px;color:#2e7d32;font-weight:700;">
        Flat ₹500 Instant Courtesy Discount · Total drops from ${basePrice} to ${discountedPrice}
      </div>
    </div>

    <!-- Product Summary Card -->
    <div style="border:1px solid #e2e0dc;border-radius:10px;padding:18px;margin:22px 0;background-color:#ffffff;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
        <tr>
          <td style="width:84px;vertical-align:top;padding-right:16px;">
            <a href="${productUrl}" style="text-decoration:none;">
              <img src="${productImg}" alt="${productTitle}" width="84" height="84" style="border-radius:8px;border:1px solid #e0deda;object-fit:cover;display:block;" />
            </a>
          </td>
          <td style="vertical-align:top;">
            <div style="font-weight:700;font-size:15px;color:#141210;margin-bottom:4px;">
              <a href="${productUrl}" style="color:#141210;text-decoration:none;">${productTitle}</a>
            </div>
            <div style="font-size:12px;color:#666666;margin-bottom:6px;">
              Size: ${productSize} · 100% Authentic Sealed Bottle · Qty: 1
            </div>
            <div style="font-size:13.5px;color:#555555;">
              MRP/Store Price: <span style="text-decoration:line-through;">${basePrice}</span> &rarr; <strong style="font-size:15px;color:#141210;">${discountedPrice} with ${courtesyCode}</strong>
            </div>
            <div style="font-size:12px;color:#2e7d32;margin-top:4px;">
              ✓ Includes Free Express Air Shipping &amp; Complimentary 7ML Paradox Tester
            </div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Quick Steps & CTAs -->
    <div style="margin:24px 0;padding:20px;background-color:#faf9f7;border:1px solid #e2e0dc;border-radius:10px;text-align:center;">
      <div style="font-size:13px;color:#444444;margin-bottom:14px;">
        <strong>Quick note:</strong> Our checkout clears the temporary cart when switching to the bank page. Simply add the bottle back to your bag and apply <strong>${courtesyCode}</strong> at checkout:
      </div>

      <div style="margin-bottom:12px;">
        <a href="${productUrl}" style="display:inline-block;width:88%;max-width:380px;background-color:#141210;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;letter-spacing:0.5px;padding:14px 20px;border-radius:8px;text-align:center;">
          Step 1: Add Stronger With You Intensely to Bag &rarr;
        </a>
      </div>

      <div>
        <a href="${checkoutUrl}" style="display:inline-block;width:88%;max-width:380px;background-color:#f5efe6;color:#6b4d24;border:1px solid #d8c8b4;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:0.4px;padding:12px 20px;border-radius:8px;text-align:center;">
          Step 2: Checkout with ${courtesyCode} Pre-Applied (${discountedPrice}) &rarr;
        </a>
      </div>
    </div>

    <p style="margin:0 0 16px 0;font-size:14px;color:#444444;">
      <strong>Tip for smooth completion:</strong> Debit cards sometimes block high-value e-commerce charges by default unless online transactions are enabled in your banking app. For instant approval, we recommend selecting <strong>UPI (Google Pay, PhonePe, or Paytm)</strong> or NetBanking at PayU checkout.
    </p>

    <p style="margin:0 0 18px 0;font-size:14px;color:#444444;">
      If you prefer paying directly via a verified UPI QR code (merchant name: <strong>Octopus Perfumes</strong>), just reply to this email or write to <a href="mailto:support@buyoctopusperfume.in" style="color:#6b4d24;font-weight:600;">support@buyoctopusperfume.in</a> and I will send it right away.
    </p>

    <p style="margin:20px 0 4px 0;">Warm regards,</p>
    <p style="margin:0;font-weight:700;color:#141210;">Mayank Agrawal</p>
    <p style="margin:0;font-size:13px;color:#666666;">Founder &middot; Octopus Luxury Perfumes</p>
    <p style="margin:4px 0 0 0;font-size:12px;color:#888888;">
      Direct Support: <a href="mailto:support@buyoctopusperfume.in" style="color:#888888;">support@buyoctopusperfume.in</a> &middot; <a href="https://buyoctopusperfume.in" style="color:#888888;">buyoctopusperfume.in</a>
    </p>

  </div>
</body>
</html>`;

const customerText = `Hi ${customerFirstName},

I was reviewing our checkout logs just now and noticed that your recent order attempt (#${orderId}) for ${productTitle} (${productSize}) did not go through because your issuing bank declined the MasterCard Debit Card ending in 7439 (bank security / online-spend restriction).

NO AMOUNT WAS DEBITED:
Because the authorization was declined at your bank's end before settlement, no funds were charged to our gateway.

Since this bottle is a fast-moving 100ml batch, I have kept your sealed unit reserved in our dispatch queue for the next 24 hours along with your complimentary 7ML Paradox EDP Pocket Tester.

To make retrying effortless, I have also unlocked a private courtesy code for you:
CODE: ${courtesyCode}
(Flat ₹500 Instant Courtesy Discount — drops your total from ${basePrice} to ${discountedPrice}, even lower than your previous checkout total)

How to complete your order in 2 quick steps (since our gateway resets the browser bag):
1. Re-add the bottle to your bag:
${productUrl}

2. Open Checkout with ${courtesyCode} pre-applied (${discountedPrice}):
${checkoutUrl}

Payment tip: Debit cards sometimes block online purchases unless e-commerce limits are enabled in your banking app. For instant approval, try UPI (Google Pay, PhonePe, Paytm) or NetBanking on PayU.

If you would prefer a direct UPI QR code (Merchant: Octopus Perfumes), simply reply to this email or message support@buyoctopusperfume.in and I will send it right away.

Warm regards,
Mayank Agrawal
Founder · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`;

// --------------------------------------------------------------------------
// 2. ADMIN ALERT EMAIL
// --------------------------------------------------------------------------
const adminEmails = [
  { email: "mayankheroagrawal25@gmail.com", name: "Mayank Agrawal (Admin)" },
  { email: "littlecodr@gmail.com", name: "Store Admin" },
  { email: "poojatradingco450@gmail.com", name: "Octopus Store Operations" },
];

const adminSubject = `🚨 [CARD DECLINED RECOVERY] ${customerFullName} - Stronger With You Intensely (${attemptedAmount}) - ${orderId}`;

const waText = encodeURIComponent(
  `Hi ${customerFirstName}, this is Mayank from Octopus Perfumes. We noticed your MasterCard Debit Card was declined by the bank during checkout for Emporio Armani Stronger With You Intensely (${orderId}). No money was deducted. We've reserved your bottle + emailed you code ${courtesyCode} (₹500 off -> ₹6,598). Would you like a quick UPI QR link to finish your order?`
);
const waLink = `https://wa.me/91${customerPhone}?text=${waText}`;

const adminHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"></head>
<body style="font-family:'Helvetica Neue',Arial,sans-serif;background-color:#F7F6F3;padding:24px;margin:0;color:#242424;">
  <div style="max-width:650px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.06);">
    <div style="background-color:#991B1B;color:#FFFFFF;padding:20px 24px;">
      <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#FECACA;font-weight:700;">HIGH-VALUE ABANDONED CART RECOVERY</div>
      <h2 style="margin:6px 0 0 0;font-size:20px;">PayU Debit Card Decline — Recovery Email Dispatched</h2>
    </div>

    <div style="padding:24px;">
      <p style="margin-top:0;font-size:14px;color:#4B5563;">
        High-intent customer <strong>${customerFullName}</strong> attempted twice to purchase <strong>${productTitle}</strong>, and both attempts were declined by the issuing bank on MasterCard Debit Card <code>XXXXXXXXXXXX7439</code>. A primary-inbox recovery email with code <strong>${courtesyCode}</strong> (₹500 off &rarr; ${discountedPrice}) has been dispatched.
      </p>

      <div style="background-color:#FEF2F2;border:1px solid #FCA5A5;border-radius:8px;padding:16px;margin:16px 0;">
        <div style="font-size:12px;font-weight:700;color:#991B1B;text-transform:uppercase;margin-bottom:8px;">PayU Failure Diagnostics</div>
        <table style="width:100%;font-size:13px;border-collapse:collapse;">
          <tr><td style="padding:4px 0;color:#6B7280;width:155px;">Order Ref ID:</td><td style="font-weight:600;color:#1F2937;">${orderId}</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280;">Error Description:</td><td style="font-weight:600;color:#DC2626;">Bank denied transaction on the card. (AUTHNEGATIVE / 63 | Security violation)</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280;">Payment Mode:</td><td style="font-weight:600;color:#1F2937;">MasterCard Debit Card (MAST · XXXX7439)</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280;">Bank Ref / PayU ID:</td><td style="font-weight:600;color:#1F2937;">003986263496 (16:13:42) · Retry PayU ID 32057473066 (04:07:50 PM, ${earlierAttemptAmount})</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280;">Attempted Amount:</td><td style="font-weight:700;color:#1F2937;">${attemptedAmount} (Offer Key: WinterSale@o1oThJyQhzJU)</td></tr>
        </table>
      </div>

      <div style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:16px;margin:16px 0;">
        <div style="font-size:12px;font-weight:700;color:#334155;text-transform:uppercase;margin-bottom:8px;">Customer Information</div>
        <table style="width:100%;font-size:13px;border-collapse:collapse;">
          <tr><td style="padding:4px 0;color:#6B7280;width:155px;">Name:</td><td style="font-weight:600;color:#1F2937;">${customerFullName}</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280;">Email:</td><td style="font-weight:600;color:#1F2937;"><a href="mailto:${customerEmail}">${customerEmail}</a></td></tr>
          <tr><td style="padding:4px 0;color:#6B7280;">Mobile:</td><td style="font-weight:600;color:#1F2937;"><a href="tel:+91${customerPhone}">+91 ${customerPhone}</a></td></tr>
          <tr><td style="padding:4px 0;color:#6B7280;">Firebase UID (UDF2):</td><td style="font-size:12px;color:#475569;font-family:monospace;">${firebaseUid}</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280;">Device:</td><td style="color:#1F2937;">Web</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280;">Cart Item:</td><td style="font-weight:600;color:#1F2937;">${productTitle} (${productSize})</td></tr>
          <tr><td style="padding:4px 0;color:#6B7280;">Recovery Offer Sent:</td><td style="font-weight:700;color:#0F766E;">Code ${courtesyCode} (${discountedPrice}) + Free 7ML Paradox Tester</td></tr>
        </table>
      </div>

      <div style="background-color:#EFF6FF;border-left:4px solid #3B82F6;padding:14px;border-radius:4px;margin-top:20px;">
        <div style="font-size:13px;font-weight:700;color:#1E40AF;margin-bottom:4px;">Recommended Immediate Follow-up for Admin:</div>
        <ol style="margin:0;padding-left:18px;font-size:13px;color:#1E3A8A;line-height:1.6;">
          <li><strong>WhatsApp Outreach:</strong> <a href="${waLink}" target="_blank" style="font-weight:bold;color:#2563EB;">Message ${customerFirstName} on WhatsApp (+91 ${customerPhone})</a> to share a direct UPI QR / payment link.</li>
          <li><strong>Phone Call:</strong> Call <a href="tel:+91${customerPhone}" style="font-weight:bold;color:#2563EB;">+91 ${customerPhone}</a> if not converted within 1–2 hours.</li>
        </ol>
      </div>
    </div>
  </div>
</body>
</html>`;

const adminText = `HIGH-VALUE CART RECOVERY ALERT - OCTOPUS PERFUMES

Order Ref: ${orderId}
Product: ${productTitle} (${productSize})
Attempted Amounts: ${attemptedAmount} (04:13:42 PM) & ${earlierAttemptAmount} (04:07:50 PM, PayU ID 32057473066)
Customer: ${customerFullName}
Email: ${customerEmail}
Mobile: +91 ${customerPhone}
Firebase UID: ${firebaseUid}
Gateway Error: Bank denied transaction on the card. (AUTHNEGATIVE / 63 | Security violation) on MasterCard Debit XXXX7439

Action Taken:
- Primary-inbox recovery email dispatched to ${customerEmail} with code ${courtesyCode} (₹500 off -> ${discountedPrice}) + 24h bottle hold + free 7ML Paradox tester.

Admin Follow-up:
- WhatsApp: ${waLink}
- Call: +91 ${customerPhone}`;

async function main() {
  const previewOnly = process.argv.includes("--preview-admin");
  if (previewOnly) {
    const previewEmail = "littlecodr@gmail.com";
    console.log(`📤 Sending exact customer recovery email preview to ${previewEmail}...`);
    const previewRes = await sendBrevoEmail({
      to: [{ email: previewEmail, name: "Mayank Agrawal (Preview)" }],
      subject: customerSubject,
      htmlContent: customerHtml,
      textContent: customerText,
      headers: {
        "X-Entity-Ref-ID": `${orderId}-PREVIEW`,
      },
    });
    console.log(`✅ Preview email dispatched to ${previewEmail}! Message ID: ${previewRes.messageId}`);
    return;
  }

  console.log("🚀 Starting cart recovery dispatch for Arnav Jasrotia via Brevo...");

  console.log(`📤 Sending customer recovery email to ${customerEmail}...`);
  const custRes = await sendBrevoEmail({
    to: [{ email: customerEmail, name: customerFullName }],
    subject: customerSubject,
    htmlContent: customerHtml,
    textContent: customerText,
    headers: {
      "X-Entity-Ref-ID": orderId,
    },
  });
  console.log(`✅ Customer recovery email dispatched! Message ID: ${custRes.messageId}`);

  console.log(`📤 Sending admin recovery alert to ${adminEmails.map((a) => a.email).join(", ")}...`);
  const adminRes = await sendBrevoEmail({
    sender: { name: "Octopus Concierge System", email: "orders@buyoctopusperfume.in" },
    to: adminEmails,
    subject: adminSubject,
    htmlContent: adminHtml,
    textContent: adminText,
    headers: {
      "X-Entity-Ref-ID": `${orderId}-ADMIN`,
    },
  });
  console.log(`✅ Admin alert email dispatched! Message ID: ${adminRes.messageId}`);

  console.log("\n🎉 Recovery workflow complete.");
}

main().catch((err) => {
  console.error("❌ Fatal error dispatching recovery emails:", err);
  process.exit(1);
});
