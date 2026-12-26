export interface OrderConfirmationItem {
  title?: string;
  variantTitle?: string;
  quantity?: number;
  price?: number;
  isGift?: boolean;
  isFree?: boolean;
}

export interface OrderConfirmationDetails {
  items?: OrderConfirmationItem[];
  subtotal?: number;
  discountAmount?: number;
  shippingFee?: number;
  promoCode?: string | null;
  paymentMode?: string;
  transactionId?: string;
  shippingAddress?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInr(amount: number | string): string {
  const num = Number(amount);
  if (!Number.isFinite(num)) return escapeHtml(amount);
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

export async function sendBrevoEmail(
  toEmail: string,
  toName: string,
  subject: string,
  htmlContent: string,
  textContent?: string,
  options?: {
    senderName?: string;
    replyToEmail?: string;
    replyToName?: string;
    bcc?: Array<{ email: string; name?: string }>;
  }
) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.error("BREVO_API_KEY is not defined");
    return { success: false, error: "API key missing" };
  }

  try {
    const payload: {
      sender: { name: string; email: string };
      to: Array<{ email: string; name: string }>;
      replyTo: { name: string; email: string };
      bcc?: Array<{ email: string; name?: string }>;
      subject: string;
      htmlContent: string;
      textContent?: string;
    } = {
      sender: { name: options?.senderName || "Octopus Perfumes", email: "orders@buyoctopusperfume.in" },
      to: [{ email: toEmail, name: toName || "Valued Customer" }],
      replyTo: {
        name: options?.replyToName || "Octopus Perfumes Concierge",
        email: options?.replyToEmail || "support@buyoctopusperfume.in",
      },
      subject,
      htmlContent,
    };

    if (options?.bcc && options.bcc.length > 0) {
      payload.bcc = options.bcc;
    }

    if (textContent) {
      payload.textContent = textContent;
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
      console.error("Brevo API error:", data);
      return { success: false, error: data.message || "Brevo API request failed" };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Failed to send Brevo email:", error);
    return { success: false, error };
  }
}

export async function sendOrderConfirmation(
  orderId: string,
  customerName: string,
  customerEmail: string,
  totalAmount: string | number,
  productInfo: string,
  details?: OrderConfirmationDetails
) {
  const cleanEmail = String(customerEmail || "").trim();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { success: false, error: "No valid email provided" };
  }

  const safeName = escapeHtml(customerName || "Valued Patron");
  const safeOrderId = escapeHtml(orderId);
  const rawItems = Array.isArray(details?.items) && details.items.length > 0 ? details.items : null;

  const itemsRowsHtml = rawItems
    ? rawItems
        .map((item) => {
          const title = escapeHtml(item.title || "Signature Eau De Parfum");
          const variant =
            item.variantTitle && item.variantTitle !== "Default Title"
              ? `<div style="font-size:12px;color:#777777;margin-top:2px;">${escapeHtml(item.variantTitle)}</div>`
              : "";
          const qty = Number(item.quantity || 1);
          const price = Number(item.price || 0);
          const lineTotal = item.isFree || price === 0 ? "Complimentary" : formatInr(price * qty);
          return `
            <tr>
              <td style="padding:12px 0;border-bottom:1px solid #E8E6E1;vertical-align:top;">
                <div style="font-size:14px;font-weight:600;color:#242424;">${title}</div>
                ${variant}
                <div style="font-size:12px;color:#777777;margin-top:2px;">Qty: ${qty}</div>
              </td>
              <td style="padding:12px 0;border-bottom:1px solid #E8E6E1;text-align:right;vertical-align:top;font-size:14px;font-weight:600;color:#242424;white-space:nowrap;">
                ${lineTotal}
              </td>
            </tr>`;
        })
        .join("")
    : `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #E8E6E1;vertical-align:top;">
            <div style="font-size:14px;font-weight:600;color:#242424;">${escapeHtml(productInfo || "Curated Fragrance Order")}</div>
          </td>
          <td style="padding:12px 0;border-bottom:1px solid #E8E6E1;text-align:right;vertical-align:top;font-size:14px;font-weight:600;color:#242424;">
            ${formatInr(totalAmount)}
          </td>
        </tr>`;

  const hasGift =
    rawItems?.some((i) => i.isFree || i.isGift || (i.title || "").toLowerCase().includes("naseem aqua")) ?? false;
  const giftRowHtml = hasGift
    ? ""
    : `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #E8E6E1;vertical-align:top;">
          <div style="font-size:14px;font-weight:600;color:#242424;">Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men &amp; Women</div>
          <div style="font-size:12px;color:#9A7953;margin-top:2px;">Complimentary Discovery Bonus</div>
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #E8E6E1;text-align:right;vertical-align:top;font-size:13px;font-weight:700;color:#347A54;">
          FREE
        </td>
      </tr>`;

  const discountHtml =
    details?.discountAmount && details.discountAmount > 0
      ? `
        <tr>
          <td style="padding:6px 0;font-size:13px;color:#347A54;">Savings${details.promoCode ? ` (${escapeHtml(details.promoCode)})` : ""}</td>
          <td style="padding:6px 0;text-align:right;font-size:13px;font-weight:600;color:#347A54;">-${formatInr(details.discountAmount)}</td>
        </tr>`
      : "";

  const shippingLabel =
    details?.shippingFee && details.shippingFee > 0 ? formatInr(details.shippingFee) : "FREE";

  const shippingBlockHtml = details?.shippingAddress
    ? `
      <div style="background-color:#F7F6F3;border:1px solid #E8E6E1;border-radius:8px;padding:16px 18px;margin-top:22px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#9A7953;margin-bottom:6px;">Dispatch Destination</div>
        <div style="font-size:13px;color:#242424;line-height:1.5;">${escapeHtml(details.shippingAddress)}</div>
      </div>`
    : "";

  const metaLineParts = [
    details?.paymentMode ? `Payment: ${escapeHtml(details.paymentMode)}` : "",
    details?.transactionId ? `Txn Ref: ${escapeHtml(details.transactionId)}` : "",
  ].filter(Boolean);

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#F7F6F3;font-family:'Helvetica Neue',Arial,sans-serif;color:#242424;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F6F3;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E8E6E1;border-radius:10px;overflow:hidden;">
          <tr>
            <td style="background-color:#141210;padding:28px 32px;border-bottom:3px solid #9A7953;">
              <div style="font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:#D4AF7A;font-weight:700;">OCTOPUS PERFUMES</div>
              <h1 style="margin:8px 0 0 0;font-family:Georgia,serif;font-size:24px;font-weight:600;color:#FFFFFF;">Your Order Is Confirmed</h1>
              <div style="margin-top:6px;font-size:13px;color:#C8C2B8;">Order Reference: <strong style="color:#FFFFFF;">#${safeOrderId}</strong></div>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 32px;">
              <p style="margin:0 0 14px 0;font-size:15px;color:#242424;">Dear ${safeName},</p>
              <p style="margin:0 0 22px 0;font-size:14px;line-height:1.65;color:#5C5954;">
                Thank you for shopping with Octopus Perfumes. Your payment has been verified and our dispatch team is preparing your sealed bottle(s) along with a complimentary Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men &amp; Women.
              </p>

              <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#9A7953;margin-bottom:8px;">Order Summary</div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border-top:1px solid #E8E6E1;">
                ${itemsRowsHtml}
                ${giftRowHtml}
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-top:14px;">
                ${discountHtml}
                <tr>
                  <td style="padding:6px 0;font-size:13px;color:#5C5954;">Insured Express Shipping</td>
                  <td style="padding:6px 0;text-align:right;font-size:13px;font-weight:600;color:#347A54;">${shippingLabel}</td>
                </tr>
                <tr>
                  <td style="padding:12px 0 0 0;border-top:1px solid #D4CFC7;font-size:16px;font-weight:700;color:#141210;">Total Paid</td>
                  <td style="padding:12px 0 0 0;border-top:1px solid #D4CFC7;text-align:right;font-size:18px;font-weight:700;color:#141210;">${formatInr(totalAmount)}</td>
                </tr>
              </table>

              ${shippingBlockHtml}
              ${
                metaLineParts.length > 0
                  ? `<p style="margin:18px 0 0 0;font-size:12px;color:#777777;">${metaLineParts.join("  •  ")}</p>`
                  : ""
              }

              <div style="margin-top:26px;text-align:center;">
                <a href="https://buyoctopusperfume.in/account?tab=orders" style="display:inline-block;background-color:#141210;color:#FFFFFF;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;padding:13px 26px;border-radius:6px;">
                  View Order &amp; Download Invoice
                </a>
              </div>

              <p style="margin:24px 0 0 0;font-size:13px;line-height:1.6;color:#5C5954;">
                You will receive your AWB tracking update shortly after dispatch. For any assistance, write to support at <strong>support@buyoctopusperfume.in</strong> or reply directly to this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#F7F6F3;padding:18px 32px;border-top:1px solid #E8E6E1;text-align:center;font-size:12px;color:#777777;">
              <div>100% Genuine Sealed Fragrances · Batch-Verified Dispatch</div>
              <div style="margin-top:4px;">© ${new Date().getFullYear()} Octopus Perfumes · Support: support@buyoctopusperfume.in</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const plainItems = rawItems
    ? rawItems
        .map(
          (i) =>
            `- ${i.title || "Fragrance"}${i.variantTitle ? ` (${i.variantTitle})` : ""} x${i.quantity || 1}: ${
              i.isFree || Number(i.price || 0) === 0 ? "FREE" : formatInr(Number(i.price || 0) * Number(i.quantity || 1))
            }`
        )
        .join("\n")
    : `- ${productInfo || "Curated Fragrance Order"}`;

  const textContent = [
    `OCTOPUS PERFUMES — ORDER CONFIRMATION`,
    `Order ID: #${orderId}`,
    ``,
    `Dear ${customerName || "Valued Patron"},`,
    `Your payment has been verified and your order is now queued for dispatch with a complimentary Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men & Women.`,
    ``,
    `Items:`,
    plainItems,
    ``,
    `Total Paid: ₹${Math.round(Number(totalAmount || 0)).toLocaleString("en-IN")}`,
    details?.shippingAddress ? `Shipping To: ${details.shippingAddress}` : "",
    ``,
    `View your order & download your invoice at: https://buyoctopusperfume.in/account?tab=orders`,
    `Need help? Contact concierge support at support@buyoctopusperfume.in or reply directly to this email`,
  ]
    .filter(Boolean)
    .join("\n");

  return sendBrevoEmail(
    cleanEmail,
    customerName || "Valued Patron",
    `Order Confirmed (#${orderId}) — Octopus Perfumes`,
    htmlContent,
    textContent
  );
}

export async function sendAbandonedCartReminder(order: {
  name?: string;
  email?: string;
  orderId?: string;
  id?: string;
  shippingDetails?: { name?: string; email?: string };
}) {
  const customerName = order.name || order.shippingDetails?.name || "there";
  const customerEmail = order.email || order.shippingDetails?.email;
  if (!customerEmail) return { success: false, error: "No email provided" };

  const safeName = escapeHtml(customerName);
  const htmlContent = `
    <div style="font-family:'Helvetica Neue',Arial,sans-serif;max-width:600px;margin:0 auto;background-color:#F7F6F3;padding:32px 16px;">
      <div style="background-color:#141210;padding:24px 28px;border-radius:10px 10px 0 0;border-bottom:3px solid #9A7953;">
        <span style="color:#D4AF7A;font-size:11px;letter-spacing:2px;text-transform:uppercase;font-weight:700;">Octopus Perfumes</span>
        <h1 style="color:#FFFFFF;font-family:Georgia,serif;font-size:24px;margin:6px 0 0 0;">Complete Your Selection</h1>
      </div>
      <div style="background-color:#FFFFFF;padding:32px 28px;border:1px solid #E8E6E1;border-top:0;border-radius:0 0 10px 10px;">
        <p style="font-size:16px;color:#242424;margin-top:0;">Hey ${safeName},</p>
        <p style="font-size:14px;color:#5C5954;line-height:1.65;">
          Your fragrance selection is still reserved in your bag, including complimentary express pan-India delivery and a free Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men &amp; Women.
        </p>
        <p style="font-size:14px;color:#5C5954;line-height:1.65;">
          Shopping ₹5,000 or more? Apply code <strong style="color:#242424;">OCTOPUS5</strong> at checkout for 5% OFF.
        </p>
        <div style="text-align:center;margin:28px 0;">
          <a href="https://buyoctopusperfume.in/checkout" style="background-color:#141210;color:#FFFFFF;padding:14px 28px;text-decoration:none;border-radius:6px;font-weight:700;font-size:13px;letter-spacing:1.2px;text-transform:uppercase;display:inline-block;">
            Resume Checkout
          </a>
        </div>
        <p style="font-size:13px;color:#777777;margin-bottom:0;">
          Warm regards,<br/><strong>Octopus Perfumes Concierge</strong>
        </p>
      </div>
    </div>
  `;

  return sendBrevoEmail(
    customerEmail,
    customerName,
    "Your reserved fragrances await — Octopus Perfumes",
    htmlContent,
    `Hey ${customerName}, your fragrance selection is still reserved at https://buyoctopusperfume.in/checkout . Orders of ₹5,000+ can apply OCTOPUS5 for 5% OFF.`
  );
}

export interface BulkOrderEmailInput {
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

export async function sendBulkOrderConfirmation(data: BulkOrderEmailInput) {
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
      ([label, val]) => `<tr>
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

  return sendBrevoEmail(
    data.email,
    data.name,
    `Bulk Order Inquiry Received (#${data.quoteId}) - Octopus Perfumes`,
    htmlContent,
    textLines.join("\n"),
    {
      senderName: "Octopus Perfumes Bulk Desk",
      replyToEmail: "bulkorders@buyoctopusperfume.in",
      replyToName: "Octopus Perfumes Bulk Desk",
      bcc: [{ email: "littlecodr@gmail.com", name: "Octopus Bulk Desk" }],
    }
  );
}
