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

const campaigns = [
  // --------------------------------------------------------------------------
  // 1. SHUHAIB RAHMAN (ORD-1795927190614)
  // --------------------------------------------------------------------------
  {
    customerName: "Shuhaib Rahman",
    customerEmail: "shuhaibrahman08@gmail.com",
    orderId: "ORD-1795927190614",
    subject: "Regarding your order #ORD-1795927190614 - Mykonos Inception & Rayhaan Aquatica",
    html: `<!DOCTYPE html>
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
      <span style="float:right;font-size:12px;color:#777777;">Order #ORD-1795927190614</span>
    </div>

    <p style="margin:0 0 16px 0;">Hi Shuhaib,</p>

    <p style="margin:0 0 16px 0;">
      I noticed your checkout session earlier today for <strong>Mykonos Inception Extrait De Parfum (100ml)</strong> and <strong>Rayhaan Aquatica Eau de Parfum (100ml)</strong> was cancelled at the payment screen before completion. No amount was charged to your account.
    </p>

    <p style="margin:0 0 16px 0;">
      Since both are fast-moving 100ml batches, I have kept both sealed bottles reserved in our dispatch queue for <strong>Malappuram, Kerala (673647)</strong> for the next 24 hours along with your complimentary <strong>7ML Paradox EDP Pocket Tester</strong>.
    </p>

    <p style="margin:0 0 18px 0;">
      To help you complete this two-bottle order smoothly (and save more than your earlier ₹4,922 checkout), I have activated an upgraded private voucher for you:
    </p>

    <!-- Courtesy Code Card -->
    <div style="border:1.5px dashed #9A7953;border-radius:10px;padding:18px;margin:20px 0;background-color:#faf9f6;text-align:center;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#9A7953;margin-bottom:6px;">
        Upgraded Personal Courtesy Code
      </div>
      <div style="font-size:22px;font-weight:800;letter-spacing:2.5px;color:#141210;font-family:monospace;background:#ffffff;display:inline-block;padding:7px 22px;border-radius:6px;border:1px solid #e8e6e1;margin-bottom:8px;">
        VIP500
      </div>
      <div style="font-size:13px;color:#2e7d32;font-weight:700;">
        Flat ₹500 Instant Discount + ₹160 Bundle Savings &middot; Total drops from ₹5,349 to ₹4,689
      </div>
    </div>

    <!-- Reserved Items Card -->
    <div style="border:1px solid #e2e0dc;border-radius:10px;padding:18px;margin:22px 0;background-color:#ffffff;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#777777;margin-bottom:12px;">
        Reserved Allocation Summary
      </div>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
        <tr>
          <td style="width:68px;vertical-align:top;padding-right:14px;padding-bottom:14px;">
            <a href="https://buyoctopusperfume.in/products/mykonos-inception-extrait-de-parfum-100ml-for-man-woman" style="text-decoration:none;">
              <img src="https://cdn.shopify.com/s/files/1/0268/8267/0792/files/25_26d3632b-766a-4adb-baaf-6992392b1d57.png?v=1779339356" alt="Mykonos Inception 100ml" width="68" height="68" style="border-radius:8px;border:1px solid #e0deda;object-fit:contain;display:block;" />
            </a>
          </td>
          <td style="vertical-align:top;padding-bottom:14px;">
            <div style="font-weight:700;font-size:14px;color:#141210;">
              <a href="https://buyoctopusperfume.in/products/mykonos-inception-extrait-de-parfum-100ml-for-man-woman" style="color:#141210;text-decoration:none;">Mykonos Inception Extrait De Parfum (100ml)</a>
            </div>
            <div style="font-size:12.5px;color:#555555;margin-top:2px;">₹2,999 &middot; Qty: 1</div>
          </td>
        </tr>
        <tr>
          <td style="width:68px;vertical-align:top;padding-right:14px;padding-bottom:10px;">
            <a href="https://buyoctopusperfume.in/products/rayhaan-aquatica-eau-de-parfum-for-men" style="text-decoration:none;">
              <img src="https://cdn.shopify.com/s/files/1/0572/8183/9279/files/bd127425-d412-4e51-bd94-d0c3afa9512a.jpg?v=1779636206" alt="Rayhaan Aquatica 100ml" width="68" height="68" style="border-radius:8px;border:1px solid #e0deda;object-fit:contain;display:block;" />
            </a>
          </td>
          <td style="vertical-align:top;padding-bottom:10px;">
            <div style="font-weight:700;font-size:14px;color:#141210;">
              <a href="https://buyoctopusperfume.in/products/rayhaan-aquatica-eau-de-parfum-for-men" style="color:#141210;text-decoration:none;">Rayhaan Aquatica Eau de Parfum for Men (100ml)</a>
            </div>
            <div style="font-size:12.5px;color:#555555;margin-top:2px;">₹2,350 &middot; Qty: 1</div>
          </td>
        </tr>
      </table>

      <div style="border-top:1px solid #eceae6;padding-top:12px;margin-top:6px;font-size:13px;color:#444444;">
        <div>Subtotal: <span style="text-decoration:line-through;color:#888888;">₹5,349</span> &rarr; <strong style="color:#141210;">₹4,689</strong> (with 3% Bundle + code <strong>VIP500</strong>)</div>
        <div style="color:#2e7d32;margin-top:4px;">✓ Includes Free Express Shipping to Malappuram &amp; Complimentary 7ML Paradox EDP Tester</div>
      </div>
    </div>

    <!-- Steps & CTAs -->
    <div style="margin:24px 0;padding:20px;background-color:#faf9f7;border:1px solid #e2e0dc;border-radius:10px;text-align:center;">
      <div style="font-size:13px;color:#444444;margin-bottom:14px;">
        Since our gateway clears the temporary browser bag on cancel, re-add both bottles below and proceed to checkout with <strong>VIP500</strong> pre-applied:
      </div>

      <div style="margin-bottom:10px;">
        <a href="https://buyoctopusperfume.in/products/mykonos-inception-extrait-de-parfum-100ml-for-man-woman" style="display:inline-block;width:90%;max-width:390px;background-color:#141210;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:13px 18px;border-radius:8px;text-align:center;">
          1. Add Mykonos Inception (100ml) &rarr;
        </a>
      </div>

      <div style="margin-bottom:10px;">
        <a href="https://buyoctopusperfume.in/products/rayhaan-aquatica-eau-de-parfum-for-men" style="display:inline-block;width:90%;max-width:390px;background-color:#141210;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:13px 18px;border-radius:8px;text-align:center;">
          2. Add Rayhaan Aquatica (100ml) &rarr;
        </a>
      </div>

      <div>
        <a href="https://buyoctopusperfume.in/checkout?coupon=VIP500" style="display:inline-block;width:90%;max-width:390px;background-color:#f5efe6;color:#6b4d24;border:1px solid #d8c8b4;text-decoration:none;font-weight:700;font-size:13px;padding:12px 18px;border-radius:8px;text-align:center;">
          3. Complete Checkout at ₹4,689 (VIP500 Applied) &rarr;
        </a>
      </div>
    </div>

    <p style="margin:0 0 16px 0;font-size:14px;color:#444444;">
      We have also enabled instant in-page UPI (Google Pay, PhonePe, Paytm), Cards, and NetBanking directly inside our checkout page so you never have to leave the site. If you prefer a direct UPI QR code instead, just reply to this email or write to <a href="mailto:support@buyoctopusperfume.in" style="color:#6b4d24;font-weight:600;">support@buyoctopusperfume.in</a>.
    </p>

    <p style="margin:20px 0 4px 0;">Warm regards,</p>
    <p style="margin:0;font-weight:700;color:#141210;">Mayank Agrawal</p>
    <p style="margin:0;font-size:13px;color:#666666;">Founder &middot; Octopus Luxury Perfumes</p>
    <p style="margin:4px 0 0 0;font-size:12px;color:#888888;">
      Direct Support: <a href="mailto:support@buyoctopusperfume.in" style="color:#888888;">support@buyoctopusperfume.in</a> &middot; <a href="https://buyoctopusperfume.in" style="color:#888888;">buyoctopusperfume.in</a>
    </p>

  </div>
</body>
</html>`,
    text: `Hi Shuhaib,

I noticed your checkout session earlier today (#ORD-1795927190614) for Mykonos Inception Extrait De Parfum (100ml) and Rayhaan Aquatica Eau de Parfum for Men (100ml) was cancelled at the payment screen before completion. No amount was charged to your account.

Since both are fast-moving 100ml batches, I have kept both sealed bottles reserved in our dispatch queue for Malappuram, Kerala (673647) for the next 24 hours along with your complimentary 7ML Paradox EDP Pocket Tester.

I have also unlocked an upgraded private courtesy code for your order:
CODE: VIP500
(Flat ₹500 instant discount + ₹160 automatic 2-bottle bundle discount — drops your total from ₹5,349 down to ₹4,689, even lower than your earlier ₹4,922 checkout.)

How to complete your order in 3 quick steps:
1. Add Mykonos Inception Extrait De Parfum (100ml):
https://buyoctopusperfume.in/products/mykonos-inception-extrait-de-parfum-100ml-for-man-woman

2. Add Rayhaan Aquatica Eau de Parfum for Men (100ml):
https://buyoctopusperfume.in/products/rayhaan-aquatica-eau-de-parfum-for-men

3. Open Checkout with VIP500 pre-applied (₹4,689 total):
https://buyoctopusperfume.in/checkout?coupon=VIP500

If you prefer completing payment directly via UPI QR code (Merchant: Octopus Perfumes), simply reply to this email or write to support@buyoctopusperfume.in.

Warm regards,
Mayank Agrawal
Founder · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`,
  },

  // --------------------------------------------------------------------------
  // 2. BHAVYA PAL (ORD-1795933144847)
  // --------------------------------------------------------------------------
  {
    customerName: "Bhavya Pal",
    customerEmail: "bhavyapal153@gmail.com",
    orderId: "ORD-1795933144847",
    subject: "Regarding your order #ORD-1795933144847 - Lattafa Ramz Silver EDP",
    html: `<!DOCTYPE html>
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
      <span style="float:right;font-size:12px;color:#777777;">Order #ORD-1795933144847</span>
    </div>

    <p style="margin:0 0 16px 0;">Hi Bhavya,</p>

    <p style="margin:0 0 16px 0;">
      I was reviewing our order logs earlier today and noticed that your mobile checkout session for <strong>Lattafa Ramz Silver Eau de Parfum for Men (100ml)</strong> timed out at the payment screen before completion.
    </p>

    <!-- Peace of Mind -->
    <div style="background-color:#f4f9f5;border:1px solid #c8e6c9;border-left:4px solid #2e7d32;border-radius:6px;padding:14px 16px;margin:18px 0;font-size:13.5px;color:#1b5e20;line-height:1.55;">
      <strong>No funds were deducted:</strong> Because the payment session expired before confirmation, no amount was charged from your account.
    </div>

    <p style="margin:0 0 16px 0;">
      To make sure you don't lose your bottle, I have kept a sealed 100ml unit on reserve for dispatch to <strong>Gomti Nagar, Lucknow (226010)</strong> for the next 24 hours along with your complimentary <strong>7ML Paradox EDP Pocket Tester</strong>.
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
        VIP250
      </div>
      <div style="font-size:13px;color:#2e7d32;font-weight:700;">
        Flat ₹250 Instant Discount &middot; Total drops from ₹1,600 to ₹1,350
      </div>
    </div>

    <!-- Product Summary Card -->
    <div style="border:1px solid #e2e0dc;border-radius:10px;padding:18px;margin:22px 0;background-color:#ffffff;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
        <tr>
          <td style="width:80px;vertical-align:top;padding-right:16px;">
            <a href="https://buyoctopusperfume.in/products/ramz-lataffa-silver" style="text-decoration:none;">
              <img src="https://cdn.shopify.com/s/files/1/0572/8183/9279/files/ramz_silver_2.png?v=1744706235" alt="Lattafa Ramz Silver 100ml" width="80" height="80" style="border-radius:8px;border:1px solid #e0deda;object-fit:contain;display:block;" />
            </a>
          </td>
          <td style="vertical-align:top;">
            <div style="font-weight:700;font-size:15px;color:#141210;margin-bottom:4px;">
              <a href="https://buyoctopusperfume.in/products/ramz-lataffa-silver" style="color:#141210;text-decoration:none;">Lattafa Ramz Silver Eau de Parfum for Men</a>
            </div>
            <div style="font-size:12px;color:#666666;margin-bottom:6px;">
              Size: 100ml &middot; 100% Original Sealed Bottle &middot; Qty: 1
            </div>
            <div style="font-size:13.5px;color:#555555;">
              Price: <span style="text-decoration:line-through;">₹1,600</span> &rarr; <strong style="font-size:15px;color:#141210;">₹1,350 with VIP250</strong>
            </div>
            <div style="font-size:12px;color:#2e7d32;margin-top:4px;">
              ✓ Includes Free Express Shipping to Lucknow &amp; Complimentary 7ML Paradox Tester
            </div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Quick Steps & CTAs -->
    <div style="margin:24px 0;padding:20px;background-color:#faf9f7;border:1px solid #e2e0dc;border-radius:10px;text-align:center;">
      <div style="font-size:13px;color:#444444;margin-bottom:14px;">
        Since the temporary browser cart clears when switching to payment, simply add your bottle back to bag and check out with <strong>VIP250</strong>:
      </div>

      <div style="margin-bottom:12px;">
        <a href="https://buyoctopusperfume.in/products/ramz-lataffa-silver" style="display:inline-block;width:88%;max-width:380px;background-color:#141210;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:14px 20px;border-radius:8px;text-align:center;">
          Step 1: Add Lattafa Ramz Silver to Bag &rarr;
        </a>
      </div>

      <div>
        <a href="https://buyoctopusperfume.in/checkout?coupon=VIP250" style="display:inline-block;width:88%;max-width:380px;background-color:#f5efe6;color:#6b4d24;border:1px solid #d8c8b4;text-decoration:none;font-weight:700;font-size:13px;padding:12px 20px;border-radius:8px;text-align:center;">
          Step 2: Checkout with VIP250 Pre-Applied (₹1,350) &rarr;
        </a>
      </div>
    </div>

    <p style="margin:0 0 16px 0;font-size:14px;color:#444444;">
      We have also upgraded our mobile checkout to support 1-tap UPI (Google Pay, PhonePe, Paytm) right inside the page without timing out. Prefer a direct UPI QR code? Just reply to this email or write to <a href="mailto:support@buyoctopusperfume.in" style="color:#6b4d24;font-weight:600;">support@buyoctopusperfume.in</a> and I will send it right away.
    </p>

    <p style="margin:20px 0 4px 0;">Warm regards,</p>
    <p style="margin:0;font-weight:700;color:#141210;">Mayank Agrawal</p>
    <p style="margin:0;font-size:13px;color:#666666;">Founder &middot; Octopus Luxury Perfumes</p>
    <p style="margin:4px 0 0 0;font-size:12px;color:#888888;">
      Direct Support: <a href="mailto:support@buyoctopusperfume.in" style="color:#888888;">support@buyoctopusperfume.in</a> &middot; <a href="https://buyoctopusperfume.in" style="color:#888888;">buyoctopusperfume.in</a>
    </p>

  </div>
</body>
</html>`,
    text: `Hi Bhavya,

I was reviewing our order logs earlier today and noticed that your mobile checkout session (#ORD-1795933144847) for Lattafa Ramz Silver Eau de Parfum for Men (100ml) timed out at the payment screen before completion.

NO FUNDS WERE DEDUCTED:
Because the payment session expired before confirmation, no amount was charged from your account.

I have kept a sealed 100ml unit reserved for dispatch to Gomti Nagar, Lucknow (226010) for the next 24 hours along with your complimentary 7ML Paradox EDP Pocket Tester.

I have also unlocked a private courtesy code for your order:
CODE: VIP250
(Flat ₹250 instant discount — drops your total from ₹1,600 down to ₹1,350.)

How to complete your order in 2 quick steps:
1. Add Lattafa Ramz Silver (100ml) to your bag:
https://buyoctopusperfume.in/products/ramz-lataffa-silver

2. Open Checkout with VIP250 pre-applied (₹1,350):
https://buyoctopusperfume.in/checkout?coupon=VIP250

If you prefer completing payment directly via UPI QR code (Merchant: Octopus Perfumes), simply reply to this email or write to support@buyoctopusperfume.in.

Warm regards,
Mayank Agrawal
Founder · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`,
  },
];

async function main() {
  const adminMirrorEmail = "littlecodr@gmail.com";
  console.log("🚀 Dispatching conversion recovery emails + exact copies to littlecodr@gmail.com...");

  for (const c of campaigns) {
    console.log(`\n📤 Sending to customer: ${c.customerName} (${c.customerEmail}) [${c.orderId}]...`);
    const custRes = await sendBrevoEmail({
      to: [{ email: c.customerEmail, name: c.customerName }],
      subject: c.subject,
      htmlContent: c.html,
      textContent: c.text,
      headers: { "X-Entity-Ref-ID": c.orderId },
    });
    console.log(`✅ Sent to ${c.customerEmail}! Message ID: ${custRes.messageId}`);

    console.log(`📤 Sending exact same email to ${adminMirrorEmail}...`);
    const mirrorRes = await sendBrevoEmail({
      to: [{ email: adminMirrorEmail, name: `Mayank (Copy: ${c.customerName})` }],
      subject: c.subject,
      htmlContent: c.html,
      textContent: c.text,
      headers: { "X-Entity-Ref-ID": `${c.orderId}-ADMIN-COPY` },
    });
    console.log(`✅ Exact copy sent to ${adminMirrorEmail}! Message ID: ${mirrorRes.messageId}`);
  }

  console.log("\n🎉 All recovery emails and exact littlecodr@gmail.com copies dispatched!");
}

main().catch((err) => {
  console.error("❌ Fatal error:", err);
  process.exit(1);
});
