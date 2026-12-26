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

async function sendBrevoEmail({ to, subject, htmlContent, textContent, headers }) {
  const payload = {
    sender: { name: "Mayank Agrawal | Octopus Perfumes Concierge", email: "orders@buyoctopusperfume.in" },
    to,
    replyTo: { name: "Octopus Perfumes Support", email: "support@buyoctopusperfume.in" },
    subject,
    htmlContent,
    textContent,
  };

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

const customerFirstName = "Abdullah";
const customerFullName = "Abdullah Jami";
const customerEmail = "sayedsafwan360@gmail.com";
const orderId = "ORD-1796102634230";
const productTitle = "Lattafa Musamam Black Intense Eau de Parfum for Men";
const productSize = "100ml";
const basePrice = "₹4,000";
const courtesyCode = "VIP500";
const discountedPrice = "₹3,500";
const productUrl = "https://buyoctopusperfume.in/products/lattafa-musamam-black-intense-eau-de-parfum-for-men";
const checkoutUrl = `https://buyoctopusperfume.in/checkout?coupon=${courtesyCode}`;
const productImg = "https://cdn.shopify.com/s/files/1/0572/8183/9279/files/httpsafnan.comcdnshopfiles9PM_ELIXIR-1.pngv_1753259405_width_2000-63.png?v=1767812937";

const subject = `Regarding your order #${orderId} - Lattafa Musamam Black Intense`;

const htmlContent = `<!DOCTYPE html>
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
      <span style="float:right;font-size:12px;color:#777777;">Order #${orderId}</span>
    </div>

    <p style="margin:0 0 16px 0;">Hi ${customerFirstName},</p>

    <p style="margin:0 0 16px 0;">
      I was reviewing our checkout logs just now and noticed that your mobile payment session for <strong>${productTitle} (${productSize})</strong> remained pending without completing at the payment screen.
    </p>

    <!-- Peace of Mind -->
    <div style="background-color:#f4f9f5;border:1px solid #c8e6c9;border-left:4px solid #2e7d32;border-radius:6px;padding:14px 16px;margin:18px 0;font-size:13.5px;color:#1b5e20;line-height:1.55;">
      <strong>No amount was debited:</strong> Because the gateway session did not receive payment confirmation, no funds were charged to your account.
    </div>

    <p style="margin:0 0 16px 0;">
      <strong>Lattafa Musamam Black Intense (100ml)</strong> is in high demand with limited sealed batches, so I have placed a 24-hour reserve on your bottle for dispatch to <strong>Mira Road East, Thane (401107)</strong> along with your complimentary <strong>7ML Paradox EDP Pocket Tester</strong>.
    </p>

    <p style="margin:0 0 18px 0;">
      I have also unlocked a private courtesy voucher exclusively for your order:
    </p>

    <!-- Courtesy Code Card -->
    <div style="border:1.5px dashed #9A7953;border-radius:10px;padding:18px;margin:20px 0;background-color:#faf9f6;text-align:center;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#9A7953;margin-bottom:6px;">
        Exclusive Order Recovery Code
      </div>
      <div style="font-size:22px;font-weight:800;letter-spacing:2.5px;color:#141210;font-family:monospace;background:#ffffff;display:inline-block;padding:7px 22px;border-radius:6px;border:1px solid #e8e6e1;margin-bottom:8px;">
        ${courtesyCode}
      </div>
      <div style="font-size:13px;color:#2e7d32;font-weight:700;">
        Flat ₹500 Instant Discount &middot; Total drops from ${basePrice} to ${discountedPrice}
      </div>
    </div>

    <!-- Product Summary Card -->
    <div style="border:1px solid #e2e0dc;border-radius:10px;padding:18px;margin:22px 0;background-color:#ffffff;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
        <tr>
          <td style="width:84px;vertical-align:top;padding-right:16px;">
            <a href="${productUrl}" style="text-decoration:none;">
              <img src="${productImg}" alt="${productTitle}" width="84" height="84" style="border-radius:8px;border:1px solid #e0deda;object-fit:contain;display:block;" />
            </a>
          </td>
          <td style="vertical-align:top;">
            <div style="font-weight:700;font-size:15px;color:#141210;margin-bottom:4px;">
              <a href="${productUrl}" style="color:#141210;text-decoration:none;">${productTitle}</a>
            </div>
            <div style="font-size:12px;color:#666666;margin-bottom:6px;">
              Size: ${productSize} &middot; 100% Authentic Sealed Bottle &middot; Qty: 1
            </div>
            <div style="font-size:13.5px;color:#555555;">
              Store Price: <span style="text-decoration:line-through;">${basePrice}</span> &rarr; <strong style="font-size:15px;color:#141210;">${discountedPrice} with ${courtesyCode}</strong>
            </div>
            <div style="font-size:12px;color:#2e7d32;margin-top:4px;">
              ✓ Includes Free Express Shipping to Thane &amp; Complimentary 7ML Paradox Tester
            </div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Quick Steps & CTAs -->
    <div style="margin:24px 0;padding:20px;background-color:#faf9f7;border:1px solid #e2e0dc;border-radius:10px;text-align:center;">
      <div style="font-size:13px;color:#444444;margin-bottom:14px;">
        Simply add the bottle back to your bag and complete checkout directly inside our site with <strong>${courtesyCode}</strong> pre-applied:
      </div>

      <div style="margin-bottom:12px;">
        <a href="${productUrl}" style="display:inline-block;width:88%;max-width:380px;background-color:#141210;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:14px 20px;border-radius:8px;text-align:center;">
          Step 1: Add Musamam Black Intense to Bag &rarr;
        </a>
      </div>

      <div>
        <a href="${checkoutUrl}" style="display:inline-block;width:88%;max-width:380px;background-color:#f5efe6;color:#6b4d24;border:1px solid #d8c8b4;text-decoration:none;font-weight:700;font-size:13px;padding:12px 20px;border-radius:8px;text-align:center;">
          Step 2: Checkout with ${courtesyCode} Pre-Applied (${discountedPrice}) &rarr;
        </a>
      </div>
    </div>

    <p style="margin:0 0 16px 0;font-size:14px;color:#444444;">
      Our mobile checkout supports instant 1-tap UPI (Google Pay, PhonePe, Paytm), Cards, and NetBanking directly inside the page. If you prefer a direct UPI QR code instead (Merchant: <strong>Octopus Perfumes</strong>), just reply to this email or write to <a href="mailto:support@buyoctopusperfume.in" style="color:#6b4d24;font-weight:600;">support@buyoctopusperfume.in</a>.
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

const textContent = `Hi ${customerFirstName},

I was reviewing our checkout logs just now and noticed that your mobile payment session (#${orderId}) for ${productTitle} (${productSize}) remained pending without completing at the payment screen.

NO AMOUNT WAS DEBITED:
Because the gateway session did not receive payment confirmation, no funds were charged to your account.

Lattafa Musamam Black Intense (100ml) has limited sealed stock, so I have placed a 24-hour reserve on your bottle for dispatch to Mira Road East, Thane (401107) along with your complimentary 7ML Paradox EDP Pocket Tester.

I have also unlocked a private courtesy voucher for your order:
CODE: ${courtesyCode}
(Flat ₹500 instant discount — drops your total from ${basePrice} to ${discountedPrice}.)

How to complete your order in 2 quick steps:
1. Add Lattafa Musamam Black Intense (100ml) to your bag:
${productUrl}

2. Open Checkout with ${courtesyCode} pre-applied (${discountedPrice}):
${checkoutUrl}

Our checkout supports instant 1-tap UPI (Google Pay, PhonePe, Paytm), Cards, and NetBanking directly inside the page. If you prefer a direct UPI QR code instead, simply reply to this email or write to support@buyoctopusperfume.in.

Warm regards,
Mayank Agrawal
Founder · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`;

async function main() {
  const adminMirrorEmail = "littlecodr@gmail.com";

  console.log(`📤 Sending recovery email to ${customerFullName} (${customerEmail}) [${orderId}]...`);
  const custRes = await sendBrevoEmail({
    to: [{ email: customerEmail, name: customerFullName }],
    subject,
    htmlContent,
    textContent,
    headers: { "X-Entity-Ref-ID": orderId },
  });
  console.log(`✅ Sent to ${customerEmail}! Message ID: ${custRes.messageId}`);

  console.log(`📤 Sending exact same email to ${adminMirrorEmail}...`);
  const mirrorRes = await sendBrevoEmail({
    to: [{ email: adminMirrorEmail, name: `Mayank (Copy: ${customerFullName})` }],
    subject,
    htmlContent,
    textContent,
    headers: { "X-Entity-Ref-ID": `${orderId}-ADMIN-COPY` },
  });
  console.log(`✅ Exact copy sent to ${adminMirrorEmail}! Message ID: ${mirrorRes.messageId}`);
}

main().catch((err) => {
  console.error("❌ Fatal error:", err);
  process.exit(1);
});
