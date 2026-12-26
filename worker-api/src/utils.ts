import type { Env } from "./types";
import { fsGetDoc, fsSetMerge } from "./firestore";

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Razorpay-Signature",
};

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

export async function sha512Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-512", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const aNorm = a.toLowerCase();
  const bNorm = b.toLowerCase();
  if (!aNorm || aNorm.length !== bNorm.length) return false;
  let diff = 0;
  for (let i = 0; i < aNorm.length; i++) {
    diff |= aNorm.charCodeAt(i) ^ bNorm.charCodeAt(i);
  }
  return diff === 0;
}

export function formatISTDate(date: Date = new Date()): string {
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export async function sendTelegramMessage(
  env: Env,
  text: string,
  botTokenOverride?: string
): Promise<boolean> {
  const botToken = botTokenOverride || env.TELEGRAM_BOT_TOKEN;
  const chatId = env.TELEGRAM_CHAT_ID || "5804733110";
  if (!botToken) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "Markdown",
        disable_web_page_preview: true,
      }),
    });
    return res.ok;
  } catch (err) {
    console.error("Telegram error:", err);
    return false;
  }
}

export interface ParsedDeviceInfo {
  ip: string;
  city: string;
  region: string;
  country: string;
  locationDisplay: string;
  deviceType: string;
  os: string;
  browser: string;
  deviceDisplay: string;
  screen?: string;
}

export function parseRequestDevice(
  req: Request,
  clientInfo?: Record<string, unknown>
): ParsedDeviceInfo {
  const h = req.headers;
  const ip =
    h.get("cf-connecting-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "Unknown IP";

  const cf = (req as Request & { cf?: Record<string, unknown> }).cf || {};
  const city = String(h.get("cf-ipcity") || cf.city || "").trim();
  const region = String(h.get("cf-region") || cf.region || "").trim();
  const country = String(h.get("cf-ipcountry") || cf.country || "IN").trim();

  const locationDisplay = [city, region, country].filter(Boolean).join(", ") || country || "Unknown Location";

  const ua = h.get("user-agent") || String(clientInfo?.userAgent || "");
  let deviceType = "Desktop";
  if (/iPad|Tablet/i.test(ua)) deviceType = "Tablet";
  else if (/Mobi|Android|iPhone/i.test(ua)) deviceType = "Mobile";

  let os = "Unknown OS";
  if (/iPhone|iPad|iOS/i.test(ua)) os = "iOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Windows NT/i.test(ua)) os = "Windows";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\//i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua)) browser = "Chrome";
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = "Safari";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";

  return {
    ip,
    city,
    region,
    country,
    locationDisplay,
    deviceType,
    os,
    browser,
    deviceDisplay: `${deviceType} • ${os} (${browser})`,
    screen: typeof clientInfo?.screen === "string" ? clientInfo.screen : undefined,
  };
}

export function pickValidEmail(...candidates: Array<unknown>): string {
  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const email = raw.trim();
    if (!email || email.includes("placeholder@") || email.includes("noreply@")) continue;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return email;
  }
  return "";
}

export function escapeHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface BulkOrderConfirmationPayload {
  quoteId: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  gstin?: string;
  purpose: string;
  quantityTier: string;
  exactQuantity: number;
  budgetPerUnit: string;
  bottleFormat: string;
  preferredBrands: string;
  deliveryDate?: string;
  cityStatePincode: string;
  multiAddressDispatch?: boolean;
  giftCustomization?: string;
  unlockedPerks: string;
}

export async function dispatchBulkOrderConfirmation(
  env: Env,
  data: BulkOrderConfirmationPayload
): Promise<{ sent: boolean; reason?: string; messageId?: string }> {
  if (!env.BREVO_API_KEY) return { sent: false, reason: "missing_brevo_key" };
  if (!data.email || !data.email.includes("@")) return { sent: false, reason: "invalid_email" };

  const safeName = escapeHtml(data.name || "Valued Partner");
  const safeQuoteId = escapeHtml(data.quoteId);
  const rows: Array<[string, string]> = [
    ["Quote Reference", `#${data.quoteId}`],
    ["Contact Name", data.name],
    ["Phone / WhatsApp", data.phone],
    ...(data.company ? [["Company / Event", data.company] as [string, string]] : []),
    ...(data.gstin ? [["GSTIN (B2B Invoice)", data.gstin] as [string, string]] : []),
    ["Order Purpose", data.purpose],
    ["Quantity Requested", `${data.exactQuantity} units (${data.quantityTier})`],
    ["Format", data.bottleFormat],
    ["Budget Range", data.budgetPerUnit],
    ["Preferred Perfumes / Brands", data.preferredBrands],
    ["Delivery Location", data.cityStatePincode],
    ...(data.deliveryDate ? [["Target Delivery Date", data.deliveryDate] as [string, string]] : []),
    ["Multi-Address Dispatch", data.multiAddressDispatch ? "Yes - Split Delivery Requested" : "Single Destination"],
    ...(data.giftCustomization ? [["Packaging / Notes", data.giftCustomization] as [string, string]] : []),
  ];

  const rowsHtml = rows
    .map(
      ([label, val]) =>
        `<tr>
          <td style="padding:8px 10px;border-bottom:1px solid #E8E6E1;color:#6E6A63;width:38%;vertical-align:top;font-size:13px;">${escapeHtml(label)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #E8E6E1;color:#141210;font-weight:600;vertical-align:top;font-size:13px;">${escapeHtml(val)}</td>
        </tr>`
    )
    .join("");

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:24px 14px;background-color:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#242424;line-height:1.6;">
  <div style="max-width:600px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E8E6E1;border-radius:10px;overflow:hidden;">
    <div style="background-color:#141210;padding:24px 28px;border-bottom:3px solid #9A7953;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#D4AF7A;font-weight:700;">OCTOPUS PERFUMES - BULK &amp; CORPORATE DESK</div>
      <h1 style="margin:8px 0 0;font-family:Georgia,serif;font-size:22px;font-weight:600;color:#FFFFFF;">Bulk Order Inquiry Received</h1>
      <div style="margin-top:4px;font-size:12.5px;color:#C8C2B8;">Reference ID: <strong style="color:#FFFFFF;">#${safeQuoteId}</strong></div>
    </div>
    <div style="padding:26px 28px;">
      <p style="margin:0 0 14px;font-size:14.5px;">Dear ${safeName},</p>
      <p style="margin:0 0 16px;font-size:14px;color:#4A4742;">
        Thank you for submitting your bulk fragrance requirement with Octopus Perfumes. Our dedicated wholesale and corporate gifting desk has logged your inquiry and is preparing a custom tiered quote along with maximum volume discounts and complimentary freebies.
      </p>
      <div style="background:#FAF7F0;border:1px solid #E5D3B3;border-left:3px solid #9A7953;border-radius:6px;padding:12px 16px;margin-bottom:18px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#9A7953;margin-bottom:4px;">Unlocked Tier Benefits</div>
        <div style="font-size:13.5px;font-weight:600;color:#141210;">${escapeHtml(data.unlockedPerks)}</div>
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border-top:1px solid #E8E6E1;margin-bottom:20px;">
        ${rowsHtml}
      </table>
      <p style="margin:0 0 16px;font-size:13.5px;color:#4A4742;">
        Need to share a specific SKU list, logo artwork, or multiple delivery addresses? Reply directly to this email or write anytime to our dedicated Bulk Orders Desk at <a href="mailto:bulkorders@buyoctopusperfume.in" style="color:#9A7953;font-weight:700;">bulkorders@buyoctopusperfume.in</a>.
      </p>
      <div style="border-top:1px solid #E8E6E1;padding-top:14px;font-size:12.5px;color:#6E6A63;">
        Warm regards,<br/>
        <strong style="color:#141210;">Mayank Agrawal | Wholesale &amp; Corporate Concierge</strong><br/>
        Direct Bulk Desk: <a href="mailto:bulkorders@buyoctopusperfume.in" style="color:#9A7953;text-decoration:none;">bulkorders@buyoctopusperfume.in</a> &middot; <a href="https://buyoctopusperfume.in/bulk-orders" style="color:#9A7953;text-decoration:none;">buyoctopusperfume.in/bulk-orders</a>
      </div>
    </div>
  </div>
</body>
</html>`;

  const textLines = [
    `OCTOPUS PERFUMES - BULK ORDER CONFIRMATION`,
    `Quote Reference: #${data.quoteId}`,
    ``,
    `Dear ${data.name},`,
    `Thank you for submitting your bulk fragrance requirement. Our wholesale & gifting desk is preparing your custom quote with volume discounts and freebies.`,
    ``,
    `Unlocked Tier Benefits: ${data.unlockedPerks}`,
    ``,
    ...rows.map(([l, v]) => `- ${l}: ${v}`),
    ``,
    `To share an SKU spreadsheet, custom sleeve details, or multi-address sheet, reply directly or email bulkorders@buyoctopusperfume.in.`,
    ``,
    `Warm regards,`,
    `Octopus Perfumes Bulk & Corporate Desk`,
    `bulkorders@buyoctopusperfume.in | https://buyoctopusperfume.in/bulk-orders`,
  ];

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.BREVO_API_KEY,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Octopus Perfumes Bulk Desk", email: "orders@buyoctopusperfume.in" },
        replyTo: { name: "Octopus Perfumes Bulk Desk", email: "bulkorders@buyoctopusperfume.in" },
        to: [{ email: data.email, name: data.name }],
        bcc: [{ email: "littlecodr@gmail.com", name: "Octopus Bulk Desk" }],
        subject: `Bulk Order Inquiry Received (#${data.quoteId}) - Octopus Perfumes`,
        htmlContent,
        textContent: textLines.join("\n"),
      }),
    });
    const resJson = (await res.json().catch(() => ({}))) as { messageId?: string };
    if (!res.ok) return { sent: false, reason: `brevo_status_${res.status}` };
    return { sent: true, messageId: resJson.messageId };
  } catch {
    return { sent: false, reason: "brevo_fetch_error" };
  }
}

interface OrderEmailItem {
  title?: string;
  name?: string;
  variantTitle?: string;
  quantity?: number;
  price?: number;
  isFree?: boolean;
}

export async function dispatchVerifiedOrderConfirmation(
  env: Env,
  params: {
    orderId: string;
    payuEmail?: string;
    payuName?: string;
    amountPaid: number | string;
    productInfo?: string;
    paymentMode?: string;
    transactionId?: string;
    fallbackUserId?: string;
  }
): Promise<{ sent: boolean; reason?: string; email?: string }> {
  const { orderId, payuEmail, payuName, amountPaid, productInfo, paymentMode, transactionId, fallbackUserId } =
    params;
  if (!orderId) return { sent: false, reason: "missing_order_id" };
  if (!env.BREVO_API_KEY) return { sent: false, reason: "missing_brevo_key" };

  try {
    const orderPath = `orders/${orderId}`;
    const snap = await fsGetDoc(orderPath);
    const data = snap.exists ? snap.data : {};

    if (data.confirmationEmailSent === true) {
      return { sent: false, reason: "already_sent" };
    }

    const shipping = (data.shippingDetails || {}) as Record<string, string | undefined>;
    const resolvedEmail = pickValidEmail(payuEmail, shipping.email, data.email);
    if (!resolvedEmail) return { sent: false, reason: "missing_email" };

    const resolvedName =
      (payuName && payuName !== "Customer" ? payuName : "") ||
      shipping.name ||
      String(data.name || "") ||
      "Valued Patron";

    const targetUserId = String(data.userId || fallbackUserId || "");
    const addressParts = [shipping.address, shipping.city, shipping.state, shipping.zip, shipping.country]
      .filter(Boolean)
      .join(", ");

    // Mark claimed immediately before sending to prevent duplicate parallel email dispatches
    await fsSetMerge(orderPath, {
      confirmationEmailSent: true,
      confirmationEmailSentAt: new Date(),
    });

    const items = Array.isArray(data.items) ? (data.items as OrderEmailItem[]) : [];
    const numericPaid = Number(amountPaid || data.amountPaid || data.total || 0);
    const itemsHtml =
      items.length > 0
        ? items
            .map((it) => {
              const rawTitle = String(it.title || it.name || "Signature Eau De Parfum");
              const isFreeGift = Boolean(
                it.isFree ||
                  (rawTitle.toLowerCase().includes("paradox") &&
                    rawTitle.toLowerCase().includes("tester"))
              );
              const displayTitle = isFreeGift
                ? "Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men & Women"
                : rawTitle;
              const title = escapeHtml(displayTitle);
              const variant = !isFreeGift && it.variantTitle ? ` (${escapeHtml(it.variantTitle)})` : "";
              const qty = Number(it.quantity || 1);
              const priceStr = isFreeGift
                ? "FREE"
                : `Rs. ${(Number(it.price || 0) * qty).toLocaleString("en-IN")}`;
              return `<tr><td style="padding:10px 0;border-bottom:1px solid #ece6da;color:#111111;font-size:14px;">${title}${variant} x ${qty}</td><td style="padding:10px 0;border-bottom:1px solid #ece6da;color:#111111;font-size:14px;text-align:right;">${priceStr}</td></tr>`;
            })
            .join("")
        : `<tr><td style="padding:10px 0;color:#111111;font-size:14px;">${escapeHtml(
            productInfo || "Octopus Perfumes Order"
          )}</td><td style="padding:10px 0;text-align:right;font-size:14px;">Rs. ${numericPaid.toLocaleString(
            "en-IN"
          )}</td></tr><tr><td style="padding:10px 0;border-bottom:1px solid #ece6da;color:#111111;font-size:14px;">Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men &amp; Women (Complimentary Bonus) x 1</td><td style="padding:10px 0;border-bottom:1px solid #ece6da;color:#111111;font-size:14px;text-align:right;">FREE</td></tr>`;

    const htmlContent = `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f7f5f0;font-family:Georgia,serif;color:#171717;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e6dfd1;">
        <tr><td style="background:#0f0f0f;padding:28px 32px;text-align:center;">
          <div style="font-size:11px;letter-spacing:4px;color:#d4af37;text-transform:uppercase;font-family:Arial,sans-serif;">Octopus Perfumes India</div>
          <h1 style="margin:10px 0 0;color:#ffffff;font-size:24px;font-weight:normal;">Order Confirmed</h1>
        </td></tr>
        <tr><td style="padding:32px;">
          <p style="font-size:16px;margin:0 0 14px;">Dear ${escapeHtml(resolvedName)},</p>
          <p style="font-size:14px;line-height:1.65;color:#44403c;margin:0 0 22px;font-family:Arial,sans-serif;">
            Thank you for ordering with Octopus Perfumes. Your payment of <strong>Rs. ${numericPaid.toLocaleString(
              "en-IN"
            )}</strong> has been verified and your factory-sealed fragrance order is queued for dispatch.
          </p>
          <table width="100%" cellspacing="0" cellpadding="0" style="background:#faf8f4;border:1px solid #ece6da;padding:16px;margin-bottom:22px;font-family:Arial,sans-serif;font-size:13px;">
            <tr><td style="padding:4px 0;color:#78716c;">Order ID</td><td style="padding:4px 0;text-align:right;font-weight:bold;">${escapeHtml(orderId)}</td></tr>
            ${transactionId ? `<tr><td style="padding:4px 0;color:#78716c;">Payment Ref</td><td style="padding:4px 0;text-align:right;">${escapeHtml(transactionId)}</td></tr>` : ""}
            ${paymentMode ? `<tr><td style="padding:4px 0;color:#78716c;">Method</td><td style="padding:4px 0;text-align:right;">${escapeHtml(paymentMode)}</td></tr>` : ""}
            ${addressParts ? `<tr><td style="padding:4px 0;color:#78716c;">Delivery Address</td><td style="padding:4px 0;text-align:right;">${escapeHtml(addressParts)}</td></tr>` : ""}
          </table>
          <table width="100%" cellspacing="0" cellpadding="0" style="font-family:Arial,sans-serif;margin-bottom:20px;">
            ${itemsHtml}
            <tr><td style="padding:14px 0 0;font-weight:bold;font-size:15px;">Total Paid</td><td style="padding:14px 0 0;font-weight:bold;font-size:15px;text-align:right;">Rs. ${numericPaid.toLocaleString("en-IN")}</td></tr>
          </table>
          <p style="font-size:13px;line-height:1.6;color:#57534e;font-family:Arial,sans-serif;margin:0 0 20px;">
            Estimated delivery is typically 4 to 7 business days across India. Track anytime at <a href="https://buyoctopusperfume.in/track?orderId=${encodeURIComponent(
              orderId
            )}" style="color:#b48a1e;">buyoctopusperfume.in/track</a>.
          </p>
          <p style="font-size:12px;color:#78716c;font-family:Arial,sans-serif;margin:0;">Need assistance? Reply to this email or write to <a href="mailto:support@buyoctopusperfume.in" style="color:#b48a1e;">support@buyoctopusperfume.in</a>.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    const brevoRes = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.BREVO_API_KEY,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Octopus Perfumes", email: "orders@buyoctopusperfume.in" },
        replyTo: { name: "Octopus Perfumes Support", email: "support@buyoctopusperfume.in" },
        to: [{ email: resolvedEmail, name: resolvedName }],
        subject: `Order Confirmed #${orderId} - Octopus Perfumes`,
        htmlContent,
        textContent: `Dear ${resolvedName}, thank you for your Octopus Perfumes order #${orderId} (Rs. ${numericPaid}). Track your shipment at https://buyoctopusperfume.in/track?orderId=${orderId}. Support: support@buyoctopusperfume.in`,
      }),
    });

    if (!brevoRes.ok) {
      await fsSetMerge(orderPath, { confirmationEmailSent: false }).catch(() => {});
      return { sent: false, reason: `brevo_status_${brevoRes.status}` };
    }

    if (targetUserId) {
      await fsSetMerge(`users/${targetUserId}/orders/${orderId}`, {
        confirmationEmailSent: true,
        confirmationEmailSentAt: new Date(),
      }).catch(() => {});
    }

    return { sent: true, email: resolvedEmail };
  } catch (err) {
    console.error("dispatchVerifiedOrderConfirmation error:", err);
    return { sent: false, reason: "dispatch_error" };
  }
}

export async function razorpayRequest<T>(
  env: Env,
  path: string,
  options: { method?: "GET" | "POST"; body?: Record<string, unknown> } = {}
): Promise<T> {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new Error("Missing Razorpay credentials");
  }
  const authHeader = "Basic " + btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: options.method || "GET",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let parsed: unknown = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { message: text };
  }
  if (!res.ok) {
    const errObj = parsed as { error?: { description?: string; reason?: string }; message?: string };
    throw new Error(
      errObj?.error?.description ||
        errObj?.error?.reason ||
        errObj?.message ||
        `Razorpay API failed (${res.status})`
    );
  }
  return parsed as T;
}
