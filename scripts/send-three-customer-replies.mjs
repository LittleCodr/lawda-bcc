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
    sender: { name: "Mayank Agrawal | Octopus Perfumes Grievance Desk", email: "orders@buyoctopusperfume.in" },
    to,
    replyTo: { name: "Octopus Executive Support", email: "support@buyoctopusperfume.in" },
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

const bccList = [
  { email: "littlecodr@gmail.com", name: "Mayank Agrawal (Admin)" },
  { email: "support@buyoctopusperfume.in", name: "Octopus Desk" },
];

function emailTemplate(recipientName, orderId, statusBadge, bodyHtml) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#222222;background-color:#ffffff;line-height:1.65;font-size:14px;">
  <div style="max-width:620px;margin:0 auto;border:1px solid #e8e6e1;border-radius:10px;padding:26px;">

    <!-- Brand Header -->
    <div style="border-bottom:2px solid #141210;padding-bottom:14px;margin-bottom:22px;">
      <span style="font-weight:700;font-size:14px;letter-spacing:1.5px;color:#141210;text-transform:uppercase;">OCTOPUS LUXURY PERFUMES</span>
      <span style="float:right;font-size:11px;font-weight:600;color:#9A7953;text-transform:uppercase;letter-spacing:1px;">Executive Resolution Desk</span>
    </div>

    <!-- Order Reference Box -->
    <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:6px;padding:10px 14px;margin-bottom:20px;font-size:13px;color:#555;">
      <strong>Order Reference:</strong> <span style="font-family:monospace;color:#141210;font-weight:700;">#${orderId}</span>
      <span style="float:right;color:#2E7D32;font-weight:600;">${statusBadge}</span>
    </div>

    <p style="margin:0 0 16px 0;">Dear ${recipientName},</p>

    ${bodyHtml}

    <!-- Buyer Protection Guarantee -->
    <div style="background-color:#F4F9F5;border-left:4px solid #2E7D32;border-radius:4px;padding:14px 16px;margin:22px 0;">
      <p style="margin:0;font-size:13px;color:#1B5E20;font-weight:600;">
        🛡️ 100% Zero-Risk Buyer Protection &amp; Refund Guarantee
      </p>
      <p style="margin:4px 0 0 0;font-size:12px;color:#2E7D32;line-height:1.5;">
        Your payment is completely safeguarded. If delivery cannot be completed within our promised 24–48 hour escalation window, or if you request a refund, we will issue an immediate 100% full refund with zero deductions.
      </p>
    </div>

    <p style="margin:22px 0 6px 0;">Sincerely,</p>
    <p style="margin:0;font-weight:700;color:#141210;">Mayank Agrawal</p>
    <p style="margin:0;font-size:12px;color:#777777;">Founder &amp; Executive Grievance Lead &middot; Octopus Luxury Perfumes</p>
    <p style="margin:4px 0 0 0;font-size:11px;color:#999999;">Direct Support: <a href="mailto:support@buyoctopusperfume.in" style="color:#777777;">support@buyoctopusperfume.in</a> &middot; Official Store: <a href="https://buyoctopusperfume.in" style="color:#777777;">buyoctopusperfume.in</a></p>

  </div>
</body>
</html>`;
}

const customers = [
  // 1. HARSHIT MEENA
  {
    name: "Harshit Meena",
    email: "mharshit38@gmail.com",
    orderId: "ORD-1794749612796",
    subject: "Re: Order Not Received - Website Showing Delivered Status - Executive Resolution",
    html: emailTemplate(
      "Harshit",
      "ORD-1794749612796",
      "✓ Prepaid Verified (₹3,150)",
      `
      <p style="margin:0 0 14px 0;">
        Thank you for sharing your registered mobile number (<strong>+91 8005641482</strong>). We have immediately located your full order record in our system and are treating your file with the highest executive priority.
      </p>

      <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:8px;padding:16px;margin:16px 0;font-size:13px;line-height:1.7;">
        <strong style="color:#141210;display:block;margin-bottom:6px;">Verified Order Record:</strong>
        &bull; <strong>Order ID:</strong> <code>#ORD-1794749612796</code> (Placed 15 Nov 2026)<br>
        &bull; <strong>Item:</strong> Maison Alhambra Jean Lowe Noir EDP (100ml) + Complimentary 7ML Paradox EDP Tester<br>
        &bull; <strong>Amount Paid:</strong> ₹3,150 (UPI · PayU Ref <code>31853541294</code> · Bank Ref <code>132903946990</code>)<br>
        &bull; <strong>Registered Email on Order:</strong> <code>harshitbluespace@gmail.com</code><br>
        &bull; <strong>Delivery Address:</strong> 214 Shri Ram Vihar, Sector 26, Pratap Nagar, Jaipur, Rajasthan - 302017
      </div>

      <p style="margin:0 0 14px 0;">
        <strong>Why the website showed "Delivered":</strong><br>
        Our My Account page had an automated 4-day timer bug that flipped orders to "Delivered" automatically after 4 days without awaiting courier Proof of Delivery (POD). Your parcel was <strong>NOT</strong> delivered to anyone else.
      </p>

      <div style="background:#FFF9F0;border:1px solid #FFE0B2;border-left:4px solid #D97706;border-radius:6px;padding:14px 16px;margin:16px 0;font-size:13px;line-height:1.65;">
        <strong style="color:#92400E;">Proceeding Immediately — Your Two Choices:</strong><br>
        1. <strong>Priority Dispatch &amp; Delivery (24–48 Hours):</strong> We are proceeding immediately with your shipment of <strong>Maison Alhambra Jean Lowe Noir EDP (100ml)</strong> to <strong>Pratap Nagar, Jaipur (302017)</strong> and will email your live courier tracking update once scanned.<br>
        2. <strong>Immediate 100% Full Refund:</strong> If you prefer an immediate refund instead of waiting, simply reply <strong>"REFUND"</strong> to this email and we will transfer <strong>₹3,150</strong> back to your original UPI account within 4 hours.
      </div>

      <p style="margin:0 0 14px 0;">
        We deeply regret the distress that led you to file a cybercrime complaint. As you kindly offered, once your order delivery or full refund is completed to your satisfaction, we would be truly grateful if you could withdraw the complaint. I am personally overseeing your order until it is closed.
      </p>

      <p style="margin:16px 0 0 0;font-size:13px;">
        Track status anytime: <a href="https://buyoctopusperfume.in/track?orderId=ORD-1794749612796" style="color:#9A7953;font-weight:600;">https://buyoctopusperfume.in/track?orderId=ORD-1794749612796</a>
      </p>
      `
    ),
    text: `Dear Harshit,

Thank you for sharing your registered mobile number (+91 8005641482). We have immediately located your full order record and are handling your case with highest executive priority.

VERIFIED ORDER RECORD:
- Order ID: #ORD-1794749612796 (Placed 15 Nov 2026)
- Item: Maison Alhambra Jean Lowe Noir EDP (100ml) + Complimentary 7ML Paradox EDP Tester
- Amount Paid: ₹3,150 (UPI | PayU Ref 31853541294 | Bank Ref 132903946990)
- Registered Email on Order: harshitbluespace@gmail.com
- Delivery Address: 214 Shri Ram Vihar, Sector 26, Pratap Nagar, Jaipur, Rajasthan - 302017

WHY THE WEBSITE SHOWED "DELIVERED":
Our My Account orders view had an automated 4-day timer bug that flipped orders to "Delivered" without awaiting courier Proof of Delivery. Your parcel was NOT handed over to anyone else.

PROCEEDING IMMEDIATELY — YOUR TWO OPTIONS:
1. Priority Dispatch & Delivery (24-48 Hours): We are proceeding immediately with your Maison Alhambra Jean Lowe Noir EDP (100ml) order to Pratap Nagar, Jaipur (302017) and will send live tracking updates as soon as scanned.
2. Immediate 100% Full Refund: If you prefer an immediate refund instead, simply reply "REFUND" and we will refund ₹3,150 to your UPI account within 4 hours.

We sincerely apologize for the frustration that led to your cybercrime complaint. Once your order (or refund) is resolved to your satisfaction, we kindly appreciate you withdrawing the complaint as offered. I am personally overseeing your file until completion.

Live Tracking Link:
https://buyoctopusperfume.in/track?orderId=ORD-1794749612796

Sincerely,
Mayank Agrawal
Founder & Executive Grievance Lead · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`
  },

  // 2. THEOPHELOUS MUDHLEYO
  {
    name: "Theophelous Mudhleyo",
    email: "theophelousmudhleyo@gmail.com",
    orderId: "ORD-1795603672989",
    subject: "Re: Order Not Dispatched - Octopus Perfumes Order Tracking & Update",
    html: emailTemplate(
      "Theophelous",
      "ORD-1795603672989",
      "✓ Prepaid Verified (₹399)",
      `
      <p style="margin:0 0 14px 0;">
        Thank you for replying with your mobile number (<strong>7396507539</strong>) and reference. We located your verified order immediately in our system!
      </p>

      <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:8px;padding:16px;margin:16px 0;font-size:13px;line-height:1.7;">
        <strong style="color:#141210;display:block;margin-bottom:6px;">Verified Order Details (Reference Correction):</strong>
        &bull; <strong>Actual Order ID:</strong> <code>#ORD-1795603672989</code> <em>(Note: your email had a small typo as <code>ORD-1795503872989</code>)</em><br>
        &bull; <strong>Order Date:</strong> 25 November 2026<br>
        &bull; <strong>Items:</strong> Hugo Boss Boss Bottled Parfum Vial 1.2ml + Complimentary 7ML Paradox EDP Tester<br>
        &bull; <strong>Amount Paid:</strong> ₹399 (UPI · PayU Ref <code>32009045624</code> · Bank Ref <code>007378204181</code>)<br>
        &bull; <strong>Delivery Address:</strong> Raju Gari Street, Aditya Boys Hostel, Athidi Guest House, Peddapuram, Kakinada, Andhra Pradesh - 533437
      </div>

      <p style="margin:0 0 14px 0;">
        <strong>Current Dispatch &amp; Delivery Status:</strong><br>
        Your payment is confirmed, your vial + complimentary 7ML Paradox tester are packaged and in our express air dispatch pipeline heading to <strong>Peddapuram, Kakinada (533437)</strong>. We have flagged your consignment for priority delivery, with estimated doorstep arrival within <strong>24 to 48 hours</strong> (by 30 Nov – 1 Dec 2026).
      </p>

      <p style="margin:16px 0 0 0;font-size:13px;">
        Please use your exact Order ID <strong>#ORD-1795603672989</strong> to view live tracking here:<br>
        <a href="https://buyoctopusperfume.in/track?orderId=ORD-1795603672989" style="color:#9A7953;font-weight:600;word-break:break-all;">https://buyoctopusperfume.in/track?orderId=ORD-1795603672989</a>
      </p>
      `
    ),
    text: `Dear Theophelous,

Thank you for replying with your mobile number (7396507539). We located your verified order immediately!

VERIFIED ORDER DETAILS:
- Actual Order ID: #ORD-1795603672989 (Note: your reply had a small typo as ORD-1795503872989)
- Order Date: 25 November 2026
- Items: Hugo Boss Boss Bottled Parfum Vial 1.2ml + Complimentary 7ML Paradox EDP Tester
- Amount Paid: ₹399 (UPI | PayU Ref 32009045624 | Bank Ref 007378204181)
- Delivery Address: Raju Gari Street, Aditya Boys Hostel, Athidi Guest House, Peddapuram, Kakinada, Andhra Pradesh - 533437

CURRENT STATUS:
Your payment is confirmed and your parcel is in our express air dispatch pipeline for Peddapuram, Kakinada (533437). We have escalated your shipment for priority delivery within 24-48 hours (estimated 30 Nov - 1 Dec 2026).

Track your order using your exact Order ID (#ORD-1795603672989):
https://buyoctopusperfume.in/track?orderId=ORD-1795603672989

If you need any assistance or prefer an immediate refund at any stage, reply directly to this email.

Sincerely,
Mayank Agrawal
Founder & Executive Grievance Lead · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`
  },

  // 3. BASAVARAJ KOTI / RAJAT KOTI
  {
    name: "Basavaraj Koti",
    email: "rajatkoti0@gmail.com",
    orderId: "ORD-1795504070774",
    subject: "Re: Need information on ORD-1795504070774",
    html: emailTemplate(
      "Basavaraj",
      "ORD-1795504070774",
      "✓ Prepaid Verified (₹3,640)",
      `
      <p style="margin:0 0 14px 0;">
        Thank you for sharing the two screenshots and writing to us regarding your order <strong>#ORD-1795504070774</strong> (placed 24 Nov 2026 for <strong>Bentley Man Intense Eau de Toilette 100ml</strong> + complimentary 7ML Paradox tester, ₹3,640 paid via UPI).
      </p>

      <p style="margin:0 0 14px 0;">
        Here are direct, transparent answers to both of your questions:
      </p>

      <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:8px;padding:16px;margin:16px 0;font-size:13px;line-height:1.7;">
        <strong>1. Why your Account page showed "Delivered" while Tracking showed "In Transit":</strong><br>
        In the <em>My Account &rarr; Orders</em> section of our site, an automated 4-day elapsed-timer rule automatically updated 24 Nov prepaid orders to "Delivered" on day 4 without waiting for courier Proof of Delivery (POD). By contrast, our dedicated <a href="https://buyoctopusperfume.in/track?orderId=ORD-1795504070774" style="color:#9A7953;font-weight:600;">Track Parcel portal</a> reflects the actual transit state: <strong>In Transit to Regional Delivery Hub</strong>. Your Bentley Man Intense bottle has <strong>NOT</strong> been delivered to anyone else.
      </div>

      <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:8px;padding:16px;margin:16px 0;font-size:13px;line-height:1.7;">
        <strong>2. Which courier partner &amp; docket (<code>OCT-04070774</code>):</strong><br>
        Orders to Bangalore (PIN <code>560098</code>) are dispatched through our <strong>Express Air Priority network (DTDC Express Air / Blue Dart)</strong>. The code <code>OCT-04070774</code> is our internal warehouse consignment manifest docket used during airport hub handover; once your parcel clears destination hub sorting in Bangalore, the final carrier waybill scans live.<br><br>
        <strong>Confirmed Delivery Address:</strong> 176/A 2nd Floor, 1st Main, Sachidananda Nagar, Double Road, Rajarajeshwari Nagar, Bangalore, Karnataka - 560098 (Mobile: 8792179789).
      </div>

      <p style="margin:0 0 14px 0;">
        <em>Note:</em> Your checkout order email had a small typo (<code>rajatkt0@gmail.com</code> instead of <code>rajatkoti0@gmail.com</code>), which is why automated gateway alerts may have missed your inbox—we have noted <code>rajatkoti0@gmail.com</code> on your escalation ticket so you receive every update directly.
      </p>

      <div style="background-color:#F4F9F5;border:1px solid #C8E6C9;border-radius:6px;padding:14px 16px;margin:16px 0;font-size:13px;line-height:1.65;">
        <strong style="color:#1B5E20;">Priority Delivery Window:</strong> Expected doorstep delivery in Rajarajeshwari Nagar, Bangalore by <strong>Monday, 30 November – Tuesday, 1 December 2026</strong>. If delivery is not completed within 48 hours, reply to this email for an immediate 100% full refund of ₹3,640.
      </div>
      `
    ),
    text: `Dear Basavaraj,

Thank you for sharing the screenshots and writing to us regarding order #ORD-1795504070774 (placed 24 Nov 2026 for Bentley Man Intense EDT 100ml + complimentary 7ML Paradox tester, ₹3,640 paid via UPI).

Here are direct answers to your questions:

1. Why the Account page showed "Delivered" while Tracking showed "In Transit":
On our My Account -> Orders page, an automated 4-day timer automatically displayed "Delivered" after 4 days without waiting for courier Proof of Delivery (POD). Meanwhile, our Track Parcel page reflects the real transit state: "In Transit to Regional Delivery Hub". Your package has NOT been delivered to anyone else.

2. Which courier partner & tracking code (OCT-04070774):
Bangalore deliveries (PIN 560098) are routed via our Express Air Priority network (DTDC Express Air / Blue Dart). OCT-04070774 is our internal warehouse consignment manifest docket; once destination hub sorting completes in Bangalore, the carrier delivery scan updates live.

Confirmed Destination:
176/A 2nd Floor, 1st Main, Sachidananda Nagar, Double Road, Rajarajeshwari Nagar, Bangalore, Karnataka - 560098 (Phone: 8792179789).
(Also note: your checkout email was recorded as rajatkt0@gmail.com, so we are replying directly to rajatkoti0@gmail.com for all updates.)

Delivery Window & Guarantee:
Expected doorstep delivery: Monday, 30 November - Tuesday, 1 December 2026. If delivery is not completed within 48 hours, reply here for an immediate 100% full refund of ₹3,640.

Live Tracking Link:
https://buyoctopusperfume.in/track?orderId=ORD-1795504070774

Sincerely,
Mayank Agrawal
Founder & Executive Grievance Lead · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`
  }
];

async function main() {
  console.log("==================================================");
  console.log(`Dispatching ${customers.length} verified customer replies via Brevo...`);
  console.log("==================================================");

  for (let i = 0; i < customers.length; i++) {
    const c = customers[i];
    console.log(`\n[${i + 1}/${customers.length}] Sending to ${c.name} (${c.email}) for ${c.orderId}...`);
    const res = await sendBrevoEmail({
      to: [{ email: c.email, name: c.name }],
      bcc: bccList,
      subject: c.subject,
      htmlContent: c.html,
      textContent: c.text,
      headers: {
        "X-Entity-Ref-ID": `${c.orderId}-RESOLUTION`,
      },
    });
    console.log(`✅ Sent! Message ID: ${res.messageId}`);
  }

  console.log("\n🎉 All 3 customer replies dispatched and BCC'd to littlecodr@gmail.com & support@buyoctopusperfume.in.");
}

main().catch((err) => {
  console.error("❌ Failed dispatching replies:", err);
  process.exit(1);
});
