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

async function sendBrevoEmail({ to, bcc, subject, htmlContent, textContent, headers }) {
  const payload = {
    sender: { name: "Mayank Agrawal | Octopus Perfumes Concierge", email: "orders@buyoctopusperfume.in" },
    to,
    replyTo: { name: "Octopus Perfumes Support", email: "support@buyoctopusperfume.in" },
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

const customerName = "Tajalli Sajad";
const customerEmail = "tajallisajad@gmail.com";
const orderId = "ORD-1796390716833";
const subject = "Re: Request for early delivery ord no 1796390716833";

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#222222;background-color:#ffffff;line-height:1.65;font-size:14.5px;">
  <div style="max-width:600px;margin:0 auto;border:1px solid #e8e6e1;border-radius:10px;padding:26px;">

    <div style="border-bottom:2px solid #141210;padding-bottom:14px;margin-bottom:22px;">
      <span style="font-weight:700;font-size:14px;letter-spacing:1.5px;color:#141210;text-transform:uppercase;">OCTOPUS LUXURY PERFUMES</span>
      <span style="float:right;font-size:11px;font-weight:600;color:#9A7953;text-transform:uppercase;letter-spacing:1px;">Priority Concierge Desk</span>
    </div>

    <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:6px;padding:10px 14px;margin-bottom:20px;font-size:13px;color:#555;">
      <strong>Order Reference:</strong> <span style="font-family:monospace;color:#141210;font-weight:700;">#${orderId}</span>
      <span style="float:right;color:#2E7D32;font-weight:600;">✓ Priority Gift Dispatch</span>
    </div>

    <p style="margin:0 0 16px 0;">Dear ${customerName},</p>

    <p style="margin:0 0 14px 0;">
      Thank you for reaching out regarding your order <strong>#${orderId}</strong> (<strong>Lattafa Velvet Oud Eau de Parfum 100ml</strong> + complimentary <strong>7ML Paradox EDP Tester</strong>) for delivery to <strong>Pondicherry (605009)</strong>, and congratulations in advance on your anniversary!
    </p>

    <div style="background-color:#F4F9F5;border:1px solid #C8E6C9;border-left:4px solid #2E7D32;border-radius:6px;padding:15px 16px;margin:16px 0;font-size:13.5px;line-height:1.65;">
      <strong style="color:#1B5E20;">Please don&apos;t worry about the 17 December date:</strong><br>
      The <strong>17 December 2026</strong> date shown on the tracking portal is simply a conservative <strong>worst-case buffer date</strong> displayed automatically in case of any unexpected transit delay while managing high daily order volume. Our usual Pan-India delivery time is <strong>4 to 7 days</strong>, so your parcel is expected to arrive well ahead of <strong>15 December 2026</strong>.
    </div>

    <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:8px;padding:16px;margin:16px 0;font-size:13px;line-height:1.7;">
      <strong style="color:#141210;display:block;margin-bottom:6px;">Priority Handling Confirmed:</strong>
      &bull; We have flagged <code>#${orderId}</code> as an <strong>Urgent Anniversary Gift</strong> with our packing and express dispatch team.<br>
      &bull; Your sealed bottle is scheduled for priority air courier dispatch to <strong>Prashanthi Nagar, Pondicherry (605009)</strong>.<br>
      &bull; Your tracking status will update automatically as soon as the carrier hub scan is completed (<a href="https://buyoctopusperfume.in/track?orderId=${orderId}" style="color:#9A7953;font-weight:600;">Track Order</a>).
    </div>

    <p style="margin:0 0 14px 0;">
      Please rest assured—our standard delivery timeline is 4–7 days and we are personally monitoring your shipment so it reaches you on time for your anniversary. If you need any further update, just reply directly to this email.
    </p>

    <p style="margin:22px 0 6px 0;">Warm regards,</p>
    <p style="margin:0;font-weight:700;color:#141210;">Mayank Agrawal</p>
    <p style="margin:0;font-size:12px;color:#777777;">Founder &middot; Octopus Luxury Perfumes</p>
    <p style="margin:4px 0 0 0;font-size:11.5px;color:#999999;">Direct Support: <a href="mailto:support@buyoctopusperfume.in" style="color:#777777;">support@buyoctopusperfume.in</a> &middot; <a href="https://buyoctopusperfume.in" style="color:#777777;">buyoctopusperfume.in</a></p>

  </div>
</body>
</html>`;

const textContent = `Dear ${customerName},

Thank you for reaching out regarding your order #${orderId} (Lattafa Velvet Oud Eau de Parfum 100ml + complimentary 7ML Paradox EDP Tester) for delivery to Pondicherry (605009), and congratulations in advance on your anniversary!

PLEASE DON'T WORRY ABOUT THE 17 DECEMBER DATE:
The 17 December 2026 date shown on the tracking portal is only a conservative worst-case buffer date displayed automatically in case of any unforeseen logistics delay while handling high daily order volume. Our usual Pan-India delivery timeline is 4 to 7 days, so your parcel is expected to reach you well before 15 December 2026.

PRIORITY HANDLING CONFIRMED:
- We have flagged #${orderId} as an Urgent Anniversary Gift with our packing and express courier dispatch team.
- Your order is scheduled for priority dispatch to Prashanthi Nagar, Pondicherry (605009).
- Track live status anytime: https://buyoctopusperfume.in/track?orderId=${orderId}

We are personally monitoring your parcel to ensure it arrives well ahead of your anniversary.

Warm regards,
Mayank Agrawal
Founder · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`;

async function main() {
  console.log(`📤 Sending early-delivery reassurance email to ${customerName} (${customerEmail}) [${orderId}]...`);
  const res = await sendBrevoEmail({
    to: [{ email: customerEmail, name: customerName }],
    bcc: [
      { email: "littlecodr@gmail.com", name: "Mayank Agrawal (Admin)" },
      { email: "support@buyoctopusperfume.in", name: "Octopus Desk" },
    ],
    subject,
    htmlContent,
    textContent,
    headers: { "X-Entity-Ref-ID": `${orderId}-EARLY-DELIVERY` },
  });
  console.log(`✅ Sent! Message ID: ${res.messageId}`);
}

main().catch((err) => {
  console.error("❌ Failed:", err);
  process.exit(1);
});
