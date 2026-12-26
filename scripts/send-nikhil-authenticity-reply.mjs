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
      apiKey = line.split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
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
    sender: { name: "Mayank Agrawal | Octopus Perfumes", email: "orders@buyoctopusperfume.in" },
    to,
    replyTo: { name: "Mayank Agrawal | Octopus Perfumes", email: "support@buyoctopusperfume.in" },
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

const customerName = "Nikhil";
const customerEmail = "u.nikhildas@gmail.com";
const subject = "Re: Verification of authenticity";

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:24px 14px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#242424;background-color:#FAF9F6;line-height:1.68;font-size:14.5px;">
  <div style="max-width:600px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E8E6E1;border-radius:10px;padding:28px 26px;">

    <!-- Octopus Luxury Perfumes Letterhead -->
    <div style="border-bottom:2px solid #141210;padding-bottom:14px;margin-bottom:20px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td style="font-weight:700;font-size:14px;letter-spacing:1.6px;color:#141210;text-transform:uppercase;">
            OCTOPUS LUXURY PERFUMES
          </td>
          <td align="right" style="font-size:11px;font-weight:600;color:#9A7953;text-transform:uppercase;letter-spacing:1px;">
            Founder&rsquo;s Desk
          </td>
        </tr>
      </table>
    </div>

    <!-- Inquiry Context Pill -->
    <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:6px;padding:10px 14px;margin-bottom:22px;font-size:12.5px;color:#5C5954;">
      <strong style="color:#141210;">Inquiry:</strong> Reef 33 &amp; Rasasi Hawas London &middot; Sourcing &amp; Authenticity
    </div>

    <p style="margin:0 0 14px 0;">Dear ${customerName},</p>

    <p style="margin:0 0 18px 0;color:#3E3C38;">
      Thank you for reaching out directly regarding <strong>Reef 33</strong> and <strong>Rasasi Hawas London</strong>. Since authenticity is the only metric that matters in fine perfumery, here are straightforward answers to each of your five questions:
    </p>

    <!-- Structured Answers Card -->
    <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-left:3px solid #9A7953;border-radius:6px;padding:18px 18px 10px 18px;margin:0 0 20px 0;">

      <p style="margin:0 0 4px 0;font-size:13px;font-weight:700;color:#141210;">
        1 &amp; 2. Sourcing Route &amp; Independent Procurement
      </p>
      <p style="margin:0 0 14px 0;font-size:13.5px;color:#4A4742;">
        As Reef Perfumes confirmed to you, Reef operates no official branch or authorized distributor network in India. Octopus Perfumes is an independent multi-brand luxury fragrance retailer&mdash;we do not claim to be an official Reef brand branch. Like other Indian niche retailers stocking Gulf releases, we procure factory-sealed retail stock directly through vetted GCC/UAE and Indian import wholesale channels.
      </p>

      <p style="margin:0 0 4px 0;font-size:13px;font-weight:700;color:#141210;">
        3 &amp; 4. Commercial Invoices &amp; Customs Documentation
      </p>
      <p style="margin:0 0 14px 0;font-size:13.5px;color:#4A4742;">
        While full wholesale procurement and GST records are maintained internally for business compliance, for standard commercial confidentiality reasons we do not share private supplier details, B2B purchase invoices, or customs dossiers externally over pre-order email.
      </p>

      <p style="margin:0 0 4px 0;font-size:13px;font-weight:700;color:#141210;">
        5. Verifiable Bottle Authenticity &amp; Guarantee
      </p>
      <p style="margin:0 0 8px 0;font-size:13.5px;color:#4A4742;">
        Every Reef and Rasasi bottle we ship arrives in original factory-cellophane-sealed packaging with verifiable batch codes stamped on both the outer box and glass flacon, accompanied by a GST invoice and backed by our 7-day unopened return guarantee. We never stock unboxed testers, refills, or third-party knockoffs.
      </p>

    </div>

    <p style="margin:0 0 16px 0;font-size:13.5px;color:#3E3C38;">
      If you prefer testing the scent profile before committing to a full bottle of Reef 33, you may also try the 10ml Reef 33 travel sample stocked on our storefront first and decide comfortably at your own pace.
    </p>

    <p style="margin:0 0 22px 0;font-size:13.5px;color:#3E3C38;">
      Should you wish to check batch readiness before placing your order, simply reply to this email and my team will take care of it right away.
    </p>

    <!-- Clean Signature -->
    <div style="border-top:1px solid #E8E6E1;padding-top:16px;">
      <p style="margin:0 0 2px 0;font-weight:700;color:#141210;">Mayank Agrawal</p>
      <p style="margin:0;font-size:12.5px;color:#6E6A63;">Founder &middot; Octopus Luxury Perfumes</p>
      <p style="margin:6px 0 0 0;font-size:12px;color:#8A847A;">
        Reply Desk: <a href="mailto:support@buyoctopusperfume.in" style="color:#9A7953;text-decoration:none;">support@buyoctopusperfume.in</a> &middot; <a href="https://buyoctopusperfume.in" style="color:#9A7953;text-decoration:none;">buyoctopusperfume.in</a>
      </p>
    </div>

  </div>
</body>
</html>`;

const textContent = `Dear ${customerName},

Thank you for reaching out directly regarding Reef 33 and Rasasi Hawas London. Here are straightforward answers to each of your five questions:

1 & 2. Sourcing Route & Independent Procurement
As Reef Perfumes confirmed to you, Reef operates no official branch or authorized distributor network in India. Octopus Perfumes is an independent multi-brand luxury fragrance retailer and does not claim to be an official Reef brand branch. Like other Indian niche retailers carrying Gulf releases, we procure factory-sealed retail units through vetted GCC/UAE and Indian import wholesale channels.

3 & 4. Commercial Invoices & Customs Documentation
While wholesale procurement and GST records are maintained internally for compliance, we do not share private supplier identities, B2B purchase invoices, or customs dossiers externally over pre-order email for commercial confidentiality reasons.

5. Verifiable Bottle Authenticity & Guarantee
Every Reef and Rasasi bottle shipped from Octopus Perfumes arrives factory-cellophane sealed with verifiable manufacturer batch codes stamped on both the outer box and glass bottle, accompanied by a GST invoice and covered by our 7-day unopened return guarantee. We never carry unboxed testers, refills, or copies.

If you prefer sampling Reef 33 before buying a full flacon, a 10ml travel sample is also listed on our storefront so you can test the fragrance on skin first.

Reply directly to this email anytime if you would like any pre-dispatch assistance.

Best regards,
Mayank Agrawal
Founder · Octopus Luxury Perfumes
support@buyoctopusperfume.in | https://buyoctopusperfume.in`;

async function main() {
  console.log(`📤 Sending themed authenticity reply to ${customerName} (${customerEmail})...`);
  const res = await sendBrevoEmail({
    to: [{ email: customerEmail, name: customerName }],
    bcc: [
      { email: "littlecodr@gmail.com", name: "Mayank Agrawal (Admin)" },
      { email: "support@buyoctopusperfume.in", name: "Octopus Desk" },
    ],
    subject,
    htmlContent,
    textContent,
    headers: {
      "X-Entity-Ref-ID": `AUTH-INQUIRY-NIKHIL-${Date.now()}`,
    },
  });
  console.log(`✅ Email sent successfully via Brevo! Message ID: ${res.messageId}`);
}

main().catch((err) => {
  console.error("❌ Failed to send email:", err);
  process.exit(1);
});
