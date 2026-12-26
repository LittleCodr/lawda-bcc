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

async function sendBrevoEmail({ senderName, to, subject, htmlContent, textContent, headers }) {
  const payload = {
    sender: { name: senderName || "Mayank Agrawal | Octopus Perfumes Concierge", email: "orders@buyoctopusperfume.in" },
    to,
    replyTo: { name: "Octopus Executive Support", email: "support@buyoctopusperfume.in" },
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

function buildWrapper(recipientName, orderRef, badgeText, bodyHtml, showGuarantee = true) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#222222;background-color:#ffffff;line-height:1.65;font-size:14.5px;">
  <div style="max-width:600px;margin:0 auto;border:1px solid #e8e6e1;border-radius:10px;padding:26px;">

    <div style="border-bottom:2px solid #141210;padding-bottom:14px;margin-bottom:22px;">
      <span style="font-weight:700;font-size:14px;letter-spacing:1.5px;color:#141210;text-transform:uppercase;">OCTOPUS LUXURY PERFUMES</span>
      <span style="float:right;font-size:11px;font-weight:600;color:#9A7953;text-transform:uppercase;letter-spacing:1px;">Executive Desk</span>
    </div>

    <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:6px;padding:10px 14px;margin-bottom:20px;font-size:13px;color:#555;">
      <strong>Reference:</strong> <span style="font-family:monospace;color:#141210;font-weight:700;">#${orderRef}</span>
      <span style="float:right;color:#141210;font-weight:600;">${badgeText}</span>
    </div>

    <p style="margin:0 0 16px 0;">Dear ${recipientName},</p>

    ${bodyHtml}

    ${
      showGuarantee
        ? `<div style="background-color:#F4F9F5;border-left:4px solid #2E7D32;border-radius:4px;padding:14px 16px;margin:22px 0;">
      <p style="margin:0;font-size:13px;color:#1B5E20;font-weight:600;">
        🛡️ 100% Buyer Protection &amp; Resolution Guarantee
      </p>
      <p style="margin:4px 0 0 0;font-size:12px;color:#2E7D32;line-height:1.5;">
        Every prepaid order on Octopus Perfumes is backed by full financial accountability and zero-deduction resolution.
      </p>
    </div>`
        : ""
    }

    <p style="margin:22px 0 6px 0;">Sincerely,</p>
    <p style="margin:0;font-weight:700;color:#141210;">Mayank Agrawal</p>
    <p style="margin:0;font-size:12px;color:#777777;">Founder &amp; Executive Grievance Lead &middot; Octopus Luxury Perfumes</p>
    <p style="margin:4px 0 0 0;font-size:11.5px;color:#999999;">Direct Desk: <a href="mailto:support@buyoctopusperfume.in" style="color:#777777;">support@buyoctopusperfume.in</a> &middot; <a href="https://buyoctopusperfume.in" style="color:#777777;">buyoctopusperfume.in</a></p>

  </div>
</body>
</html>`;
}

const replies = [
  // --------------------------------------------------------------------------
  // 1. NAWED ANWAR — Formal NCH / Cybercrime / Chargeback Hold Clarification
  // --------------------------------------------------------------------------
  {
    name: "Nawed Anwar",
    email: "nawedanwar54@gmail.com",
    senderName: "Mayank Agrawal | Octopus Perfumes Grievance Desk",
    orderId: "ORD-1794885882788",
    subject: "Re: Formal Complaint - Order Not Delivered | Order ID: ORD-1794885882788 (NCH Ref: 10765736)",
    html: buildWrapper(
      "Nawed Anwar",
      "ORD-1794885882788",
      "NCH Ref #10765736 · ₹599",
      `
      <p style="margin:0 0 14px 0;">
        Thank you for your follow-up regarding order <strong>#ORD-1794885882788</strong> (₹599) and National Consumer Helpline reference <strong>#10765736</strong>.
      </p>

      <p style="margin:0 0 14px 0;">
        We want to give you an honest and transparent update on why a manual refund could not be processed from our merchant dashboard after your grievance was escalated:
      </p>

      <div style="background:#FFF9F0;border:1px solid #FFE0B2;border-left:4px solid #D97706;border-radius:6px;padding:15px 16px;margin:16px 0;font-size:13.5px;line-height:1.7;">
        <strong>Active Chargeback &amp; Regulatory Hold on Transaction (₹599):</strong><br>
        Because this transaction was already reported through external complaint / cybercrime &amp; banking dispute channels, the corresponding amount of <strong>₹599</strong> has been flagged as a chargeback/dispute hold and <strong>automatically deducted/frozen from our merchant settlement balance</strong> by our payment gateway and compliance authorities.<br><br>
        Under payment gateway and banking compliance rules, once an amount is debited from a merchant's balance under an active dispute or cybercrime/NCH lien, <strong>our merchant portal is locked from issuing a parallel manual refund</strong>—as doing so creates a duplicate settlement conflict while the bank/authority already holds those funds.
      </div>

      <p style="margin:0 0 14px 0;">
        <strong>How This Can Be Resolved:</strong>
      </p>
      <ul style="padding-left:20px;margin:0 0 16px 0;font-size:13.5px;line-height:1.7;">
        <li><strong>Via the Active Dispute Channel:</strong> While the NCH / bank / cybercrime hold remains open, our merchant team cannot override the gateway lock, and the held ₹599 will be settled directly through the banking/dispute authority handling your claim upon completion of their review.</li>
        <li><strong>If You Prefer Direct Settlement From Us:</strong> If you would like us to issue the ₹599 directly via UPI from our end instead, you would first need to formally close/withdraw the active NCH and bank/cybercrime dispute so the chargeback hold on our payment balance is lifted, and share the closure confirmation with us.</li>
      </ul>

      <p style="margin:0;">
        We respect your decision either way and remain fully cooperative with your bank and regulatory authorities so your ₹599 is returned to you cleanly without duplication.
      </p>
      `,
      false
    ),
    text: `Dear Nawed Anwar,

Thank you for your follow-up regarding order #ORD-1794885882788 (₹599) and National Consumer Helpline reference #10765736.

We want to provide a clear and transparent explanation of why a manual refund could not be triggered from our merchant dashboard:

ACTIVE CHARGEBACK & COMPLIANCE HOLD ON TRANSACTION (₹599):
Because this transaction was reported through external complaint / cybercrime & banking dispute channels, the corresponding ₹599 amount has already been flagged as a chargeback/dispute hold and deducted/frozen from our merchant payment balance by our payment gateway and compliance systems.

Under banking and payment gateway rules, once funds are debited/held from our merchant balance under an active dispute or cybercrime/NCH hold, our system is restricted from processing a separate manual refund from our end.

HOW THIS CAN BE RESOLVED:
1. Via the Active Dispute Channel: While the NCH / bank / cybercrime hold remains active, we cannot handle or override the settlement from our portal, and the held ₹599 will be released directly through the banking/dispute authority reviewing your claim.
2. Direct Merchant Settlement Option: If you prefer us to settle ₹599 directly from our end instead, please formally withdraw/close the active NCH and bank/cybercrime dispute and share the closure confirmation so the gateway releases the hold on our balance.

We remain fully cooperative with your bank and authorities so your ₹599 is settled cleanly.

Sincerely,
Mayank Agrawal
Founder & Executive Grievance Lead · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`,
  },

  // --------------------------------------------------------------------------
  // 2. DEBOSMITA MAJUMDER — ORD-1795585021119 Courier & AWB Clarification
  // --------------------------------------------------------------------------
  {
    name: "Debosmita Majumder",
    email: "debosmitamajumder35@gmail.com",
    senderName: "Mayank Agrawal | Octopus Perfumes Grievance Desk",
    orderId: "ORD-1795585021119",
    subject: "Re: Urgent: Request for Actual Courier Details and AWB Verification – ORD-1795585021119",
    html: buildWrapper(
      "Debosmita",
      "ORD-1795585021119",
      "✓ Prepaid Verified (₹2,750)",
      `
      <p style="margin:0 0 14px 0;">
        Thank you for writing to us regarding your prepaid order <strong>#ORD-1795585021119</strong> placed on 25 November 2026 for <strong>Lattafa Maahir Legacy Eau de Parfum for Men (100ml)</strong> + complimentary <strong>7ML Paradox EDP Tester</strong> (₹2,750 paid via UPI, Ref <code>32004431340</code>) for delivery to <strong>Thakurpukur, Kolkata (700063)</strong>.
      </p>

      <p style="margin:0 0 14px 0;">
        Please accept our sincere apologies for missing the 29 November estimated delivery window and for the confusion caused by our tracking page milestones. Here is complete, point-by-point transparency on everything you asked:
      </p>

      <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:8px;padding:16px;margin:16px 0;font-size:13px;line-height:1.75;">
        <strong>1. Why the portal displayed "Express Air Shipping" &amp; <code>OCT-85021119</code>:</strong><br>
        <code>OCT-85021119</code> is our <strong>internal warehouse consignment manifest reference</strong>, and "Express Air Shipping" is our internal shipping tier label—not the name of a third-party courier company. When a third-party carrier AWB has not yet synced back to our database, the tracking portal displays that internal docket placeholder and automated time-based milestones.<br><br>
        <strong>2. Courier Partner &amp; Official Contacts for Kolkata (700063):</strong><br>
        Our Kolkata prepaid shipments are dispatched via <strong>DTDC Express Air</strong> (Customer Care: <code>customersupport@dtdc.com</code> | <code>+91 9606911811</code> | <a href="https://www.dtdc.in/tracking/shipment-tracking.asp" style="color:#9A7953;">dtdc.in/tracking/shipment-tracking.asp</a>) or <strong>Blue Dart Express</strong> (<a href="https://www.bluedart.com" style="color:#9A7953;">bluedart.com</a>).<br><br>
        <strong>3. Live Carrier AWB &amp; Pickup Scan Verification:</strong><br>
        We have escalated <code>#ORD-1795585021119</code> to our fulfillment &amp; warehouse dispatch lead right now to pull the exact third-party carrier AWB barcode, pickup timestamp, and hub scan proof. We will reply directly on this thread with your verified carrier AWB within <strong>24 hours</strong>, with priority delivery targeted within <strong>24–48 hours</strong>.
      </div>

      <div style="background:#FFF9F0;border:1px solid #FFE0B2;border-left:4px solid #D97706;border-radius:6px;padding:14px 16px;margin:16px 0;font-size:13px;line-height:1.65;">
        <strong>Prefer Not to Wait? Immediate Full Refund Option:</strong><br>
        Since this is a prepaid order and we missed your 29 November estimate, if we are unable to confirm active courier delivery within 48 hours—or if you prefer an immediate cancellation right now—simply reply <strong>"REFUND"</strong> to this email and we will process a <strong>100% full refund of ₹2,750</strong> back to your original UPI account within 4 business hours, no questions asked.
      </div>
      `,
      true
    ),
    text: `Dear Debosmita,

Thank you for writing to us regarding your prepaid order #ORD-1795585021119 placed on 25 November 2026 for Lattafa Maahir Legacy Eau de Parfum for Men (100ml) + complimentary 7ML Paradox EDP Tester (₹2,750 paid via UPI, Ref 32004431340) for delivery to Thakurpukur, Kolkata (700063).

Please accept our sincere apologies for missing the 29 November estimate and for the confusing milestones on the tracking page. Here is complete clarity on your questions:

1. About "Express Air Shipping" & OCT-85021119:
OCT-85021119 is our internal warehouse consignment manifest docket, and "Express Air Shipping" is our internal dispatch tier label—not a third-party courier company name. Because the external carrier AWB had not yet synced back into the portal, the page displayed automated placeholder milestones.

2. Courier Partner & Official Contacts (Kolkata 700063):
Our prepaid dispatches to Kolkata are routed via DTDC Express Air (customersupport@dtdc.com | +91 9606911811 | https://www.dtdc.in/tracking/shipment-tracking.asp) or Blue Dart Express (https://www.bluedart.com).

3. Carrier AWB & Pickup Confirmation:
We have immediately escalated #ORD-1795585021119 with our warehouse dispatch lead to pull the exact carrier-issued AWB number and pickup timestamp. We will email you the verified carrier AWB within 24 hours, with priority delivery targeted within 24-48 hours.

IMMEDIATE FULL REFUND OPTION:
If you prefer not to wait, or if active courier delivery is not confirmed within 48 hours, simply reply "REFUND" and we will process an immediate 100% full refund of ₹2,750 back to your UPI account within 4 business hours.

Sincerely,
Mayank Agrawal
Founder & Executive Grievance Lead · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`,
  },

  // --------------------------------------------------------------------------
  // 3. SHUHAIB RAHMAN — Callback Request Before Order Confirmation
  // --------------------------------------------------------------------------
  {
    name: "Shuhaib Rahman",
    email: "shuhaibrahman08@gmail.com",
    senderName: "Mayank Agrawal | Octopus Perfumes Concierge",
    orderId: "ORD-1795927190614",
    subject: "Re: Regarding your order #ORD-1795927190614 - Mykonos Inception & Rayhaan Aquatica",
    html: buildWrapper(
      "Shuhaib",
      "ORD-1795927190614",
      "Callback Request · Malappuram",
      `
      <p style="margin:0 0 14px 0;">
        Thank you for replying, and please accept my apologies for not including a direct callback option in my previous message.
      </p>

      <p style="margin:0 0 14px 0;">
        We would be delighted to speak with you personally before you confirm your order for <strong>Mykonos Inception Extrait De Parfum (100ml)</strong> and <strong>Rayhaan Aquatica Eau de Parfum for Men (100ml)</strong>.
      </p>

      <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:8px;padding:16px;margin:16px 0;font-size:13.5px;line-height:1.7;">
        <strong>Direct Callback Confirmation:</strong><br>
        We have your registered mobile number <strong>+91 9072111108</strong> from your checkout profile. Please reply with <strong>"CALL NOW"</strong> or let us know your preferred time slot today, and our senior concierge specialist will call you directly on <strong>+91 9072111108</strong> to answer any questions about batch codes, factory sealing, shipping to Malappuram (673647), or payment.
      </div>

      <p style="margin:0 0 14px 0;font-size:13.5px;color:#444444;">
        For your complete peace of mind ahead of our call:
      </p>
      <ul style="padding-left:20px;margin:0 0 16px 0;font-size:13px;line-height:1.7;color:#444444;">
        <li>Both bottles are <strong>100% original, brand new, and factory cellophane sealed</strong> with verifiable batch codes and a formal GST invoice.</li>
        <li>Your private courtesy code <strong>VIP500</strong> remains active (total <strong>₹4,689</strong> including the ₹160 bundle discount, free insured express shipping, and complimentary 7ML Paradox EDP Tester).</li>
        <li>Verified PayU merchant name on UPI / Cards: <strong>Octopus Perfumes</strong>.</li>
      </ul>

      <p style="margin:0;">
        Looking forward to speaking with you shortly! Just reply with your preferred time to call <strong>+91 9072111108</strong>.
      </p>
      `,
      true
    ),
    text: `Dear Shuhaib,

Thank you for replying, and apologies for not including a phone callback option in my previous message.

We would be happy to speak with you personally before you confirm your order for Mykonos Inception Extrait De Parfum (100ml) and Rayhaan Aquatica Eau de Parfum for Men (100ml).

DIRECT CALLBACK ON +91 9072111108:
We have your registered number +91 9072111108 on file. Simply reply "CALL NOW" or share your preferred time window today, and our senior concierge specialist will call you directly on +91 9072111108 to walk through batch codes, sealed authenticity, shipping to Malappuram (673647), or payment options.

Quick confirmation ahead of our call:
- Both bottles are 100% original, brand new, factory cellophane sealed with GST invoice.
- Your VIP500 voucher remains held (₹4,689 total including ₹160 bundle savings + free 7ML Paradox EDP Tester + free insured air shipping).
- Verified PayU merchant name: Octopus Perfumes.

Looking forward to speaking with you shortly!

Sincerely,
Mayank Agrawal
Founder & Concierge Lead · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`,
  },
];

async function main() {
  const adminMirrorEmail = "littlecodr@gmail.com";
  console.log("🚀 Dispatching 3 polite customer replies + exact copies to littlecodr@gmail.com...");

  for (const r of replies) {
    console.log(`\n📤 Sending to ${r.name} (${r.email}) [${r.orderId}]...`);
    const custRes = await sendBrevoEmail({
      senderName: r.senderName,
      to: [{ email: r.email, name: r.name }],
      subject: r.subject,
      htmlContent: r.html,
      textContent: r.text,
      headers: { "X-Entity-Ref-ID": `${r.orderId}-REPLY` },
    });
    console.log(`✅ Sent to ${r.email}! Message ID: ${custRes.messageId}`);

    console.log(`📤 Sending exact same email copy to ${adminMirrorEmail}...`);
    const mirrorRes = await sendBrevoEmail({
      senderName: r.senderName,
      to: [{ email: adminMirrorEmail, name: `Mayank (Copy: ${r.name})` }],
      subject: r.subject,
      htmlContent: r.html,
      textContent: r.text,
      headers: { "X-Entity-Ref-ID": `${r.orderId}-ADMIN-COPY` },
    });
    console.log(`✅ Copy sent to ${adminMirrorEmail}! Message ID: ${mirrorRes.messageId}`);
  }

  console.log("\n🎉 All 3 replies and exact littlecodr@gmail.com copies dispatched!");
}

main().catch((err) => {
  console.error("❌ Fatal error:", err);
  process.exit(1);
});
