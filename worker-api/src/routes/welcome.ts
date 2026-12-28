import type { Env } from "../types";
import { fsGetDoc, fsSetMerge } from "../firestore";
import {
  checkFirstOrderEligibility,
  computeVerifiedServerPricing,
  isValidEmailSyntax,
  normalizeEmail,
  sha256HexPrefix,
  WELCOME_OFFER_CODE,
  type RawCartItemInput,
} from "../pricing";
import {
  escapeHtml,
  formatISTDate,
  jsonResponse,
  parseRequestDevice,
  sendTelegramMessage,
} from "../utils";

export interface PreferenceRouteConfig {
  id: string;
  label: string;
  ctaLabel: string;
  href: string;
}

export const WELCOME_PREFERENCES: Record<string, PreferenceRouteConfig> = {
  "middle-eastern": {
    id: "middle-eastern",
    label: "Middle Eastern",
    ctaLabel: "Explore Middle Eastern Scents",
    href: "/collections/middle-eastern-perfumes",
  },
  niche: {
    id: "niche",
    label: "Niche & Luxury",
    ctaLabel: "Shop Niche & Luxury",
    href: "/collections/niche-perfumes",
  },
  men: {
    id: "men",
    label: "Men's Scents",
    ctaLabel: "Shop Men's Perfumes",
    href: "/collections/men",
  },
  women: {
    id: "women",
    label: "Women's Scents",
    ctaLabel: "Shop Women's Perfumes",
    href: "/collections/women",
  },
  oud: {
    id: "oud",
    label: "Oud & Amber",
    ctaLabel: "Explore Oud & Amber",
    href: "/collections/amber-oud",
  },
  fresh: {
    id: "fresh",
    label: "Fresh & Citrus",
    ctaLabel: "Explore Fresh & Citrus",
    href: "/collections/citrus-fresh",
  },
};

export const DEFAULT_BEST_FIT: PreferenceRouteConfig = {
  id: "bestsellers",
  label: "All Scents",
  ctaLabel: "Shop Bestsellers",
  href: "/collections/bestsellers",
};

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 8;

function resolvePreferenceConfig(rawPref: unknown): PreferenceRouteConfig {
  const key = String(rawPref || "")
    .trim()
    .toLowerCase();
  return WELCOME_PREFERENCES[key] || DEFAULT_BEST_FIT;
}

async function checkAndRecordRateLimit(ip: string): Promise<{ allowed: boolean; retryAfterSec?: number }> {
  const cleanIp = String(ip || "unknown").trim();
  const ipHash = await sha256HexPrefix(`welcome_ip:${cleanIp}`, 24);
  const docPath = `rate_limits/welcome_${ipHash}`;
  const now = Date.now();

  try {
    const snap = await fsGetDoc(docPath);
    const windowStart = Number(snap.data.windowStart || 0);
    const count = Number(snap.data.count || 0);

    if (snap.exists && now - windowStart < RATE_LIMIT_WINDOW_MS) {
      if (count >= RATE_LIMIT_MAX_ATTEMPTS) {
        const retryAfterSec = Math.max(60, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - windowStart)) / 1000));
        return { allowed: false, retryAfterSec };
      }
      await fsSetMerge(docPath, {
        count: count + 1,
        windowStart,
        updatedAt: new Date(now).toISOString(),
      }).catch(() => {});
      return { allowed: true };
    }

    await fsSetMerge(docPath, {
      count: 1,
      windowStart: now,
      updatedAt: new Date(now).toISOString(),
    }).catch(() => {});
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}

async function upsertBrevoWelcomeContact(
  env: Env,
  email: string,
  preferenceLabel: string
): Promise<{ ok: boolean }> {
  if (!env.BREVO_API_KEY) return { ok: false };
  try {
    const res = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "api-key": env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        email,
        updateEnabled: true,
        attributes: {
          SOURCE: "Welcome Offer Popup",
          PREFERENCE: preferenceLabel,
          WELCOME_CODE: WELCOME_OFFER_CODE,
        },
      }),
    });
    if (res.ok || res.status === 204) return { ok: true };
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    return { ok: Boolean(data.message?.includes("Contact already exist")) };
  } catch {
    return { ok: false };
  }
}

async function sendWelcomeOfferEmail(
  env: Env,
  params: { email: string; bestFit: PreferenceRouteConfig }
): Promise<{ sent: boolean; reason?: string }> {
  if (!env.BREVO_API_KEY) return { sent: false, reason: "missing_brevo_key" };

  const shopPath = params.bestFit.href;
  const shopUrl = `https://buyoctopusperfume.in${shopPath}`;
  const prefSentence =
    params.bestFit.id !== "bestsellers"
      ? `Since you picked <strong>${escapeHtml(params.bestFit.label)}</strong>, we have pulled together the collection most likely to suit your taste.`
      : `You can browse our full collection of Designer, Niche, and Middle Eastern fragrances below.`;

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
</head>
<body style="margin:0;padding:24px 14px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#242424;background-color:#FAF9F6;line-height:1.68;font-size:14.5px;">
  <div style="max-width:600px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E8E6E1;border-radius:10px;padding:28px 26px;">

    <div style="border-bottom:2px solid #141210;padding-bottom:14px;margin-bottom:20px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td style="font-weight:700;font-size:14px;letter-spacing:1.4px;color:#141210;text-transform:uppercase;">
            OCTOPUS PERFUMES
          </td>
          <td align="right" style="font-size:11px;font-weight:600;color:#9A7953;text-transform:uppercase;letter-spacing:1px;">
            Concierge Note
          </td>
        </tr>
      </table>
    </div>

    <p style="margin:0 0 14px 0;">Hello,</p>

    <p style="margin:0 0 14px 0;color:#3E3C38;">
      Thank you for reaching out on Octopus Perfumes. As requested, here is your first-order code saved against your session so it fills in automatically when you check out.
    </p>

    <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-left:3px solid #9A7953;border-radius:6px;padding:16px 18px;margin:18px 0;">
      <p style="margin:0 0 8px 0;font-size:13px;font-weight:700;color:#141210;">
        Code: <span style="font-family:monospace;letter-spacing:1px;">${WELCOME_OFFER_CODE}</span>
      </p>
      <p style="margin:0 0 6px 0;font-size:13.5px;color:#3E3C38;">
        - Applies a 10 percent reduction on your first order with zero minimum cart value.
      </p>
      <p style="margin:0 0 6px 0;font-size:13.5px;color:#3E3C38;">
        - Includes complimentary pan-India dispatch with no minimum cart value.
      </p>
      <p style="margin:0;font-size:13.5px;color:#3E3C38;">
        - Valid for first-time customers, limited to one code per order.
      </p>
    </div>

    <p style="margin:0 0 14px 0;color:#3E3C38;">
      ${prefSentence} You can view it directly here:
      <a href="${escapeHtml(shopUrl)}" style="color:#9A7953;font-weight:600;text-decoration:underline;">${escapeHtml(params.bestFit.ctaLabel)}</a>
    </p>

    <p style="margin:0 0 18px 0;color:#3E3C38;">
      If you would like help picking between two fragrances or checking batch details before ordering, simply reply to this email and our desk will assist you.
    </p>

    <div style="border-top:1px solid #E8E6E1;padding-top:16px;margin-top:20px;">
      <p style="margin:0 0 2px 0;font-weight:700;color:#141210;">Mayank Agrawal</p>
      <p style="margin:0;font-size:12.5px;color:#6E6A63;">Founder - Octopus Perfumes</p>
      <p style="margin:6px 0 0 0;font-size:12px;color:#8A847A;">
        Support: <a href="mailto:support@buyoctopusperfume.in" style="color:#9A7953;text-decoration:none;">support@buyoctopusperfume.in</a> -
        <a href="https://buyoctopusperfume.in" style="color:#9A7953;text-decoration:none;">buyoctopusperfume.in</a> -
        <a href="https://buyoctopusperfume.in/pages/privacy-policy" style="color:#8A847A;text-decoration:underline;">Privacy Policy</a>
      </p>
    </div>

  </div>
</body>
</html>`;

  const textContent = [
    `Hello,`,
    ``,
    `Thank you for reaching out on Octopus Perfumes. Here is your first-order code, which is also saved for checkout.`,
    ``,
    `Code: ${WELCOME_OFFER_CODE}`,
    `- 10 percent reduction on your first order with no minimum cart requirement`,
    `- Complimentary pan-India delivery with no minimum cart value`,
    `- Valid on first-time orders only, one code per order`,
    ``,
    `${params.bestFit.ctaLabel}: ${shopUrl}`,
    ``,
    `If you would like help choosing a fragrance or checking batch details before ordering, reply to this email anytime.`,
    ``,
    `Best regards,`,
    `Mayank Agrawal`,
    `Founder - Octopus Perfumes`,
    `support@buyoctopusperfume.in | https://buyoctopusperfume.in`,
    `Privacy Policy: https://buyoctopusperfume.in/pages/privacy-policy`,
  ].join("\n");

  const refId = `WELCOME-${WELCOME_OFFER_CODE}-${await sha256HexPrefix(params.email, 12)}-${Date.now()}`;

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.BREVO_API_KEY,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Mayank Agrawal | Octopus Perfumes", email: "orders@buyoctopusperfume.in" },
        replyTo: { name: "Mayank Agrawal | Octopus Perfumes", email: "support@buyoctopusperfume.in" },
        to: [{ email: params.email }],
        subject: `Your Octopus Perfumes welcome note (${WELCOME_OFFER_CODE})`,
        htmlContent,
        textContent,
        headers: {
          "X-Entity-Ref-ID": refId,
        },
      }),
    });

    if (!res.ok) {
      return { sent: false, reason: `brevo_status_${res.status}` };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: "brevo_fetch_error" };
  }
}

export async function handleWelcomeEligibilityGet(req: Request): Promise<Response> {
  try {
    const url = new URL(req.url);
    const email = normalizeEmail(url.searchParams.get("email") || "");
    const userId = String(url.searchParams.get("uid") || "").trim();

    if (email && isValidEmailSyntax(email)) {
      const emailHash = await sha256HexPrefix(email);
      try {
        const subSnap = await fsGetDoc(`welcome_subscribers/${emailHash}`);
        if (subSnap.exists && subSnap.data.welcomeEmailSent === true) {
          return jsonResponse({ eligible: false, reason: "already_subscribed" });
        }
      } catch {
        // Ignore read error
      }
    }

    if ((email && isValidEmailSyntax(email)) || (userId && !userId.startsWith("guest_"))) {
      const elig = await checkFirstOrderEligibility({ email, userId });
      if (!elig.eligible) {
        return jsonResponse({ eligible: false, reason: elig.reason });
      }
    }

    return jsonResponse({ eligible: true, reason: "eligible" });
  } catch {
    return jsonResponse({ eligible: true, reason: "eligible" });
  }
}

export async function handleWelcomeOfferPost(req: Request, env: Env): Promise<Response> {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      email?: string;
      preference?: string;
      page?: string;
      website?: string;
      hp?: string;
      honeypot?: string;
      clientInfo?: Record<string, unknown>;
    };

    // Bot honeypot trap: return plausible 200 silently without touching providers or DB
    const trapValue = String(body.website || body.hp || body.honeypot || "").trim();
    if (trapValue) {
      return jsonResponse({
        ok: true,
        code: WELCOME_OFFER_CODE,
        ignored: true,
        bestFit: DEFAULT_BEST_FIT,
      });
    }

    const email = normalizeEmail(body.email);
    if (!isValidEmailSyntax(email)) {
      return jsonResponse(
        { ok: false, error: "Please enter a valid email address." },
        400
      );
    }

    const deviceInfo = parseRequestDevice(req, body.clientInfo);
    const rate = await checkAndRecordRateLimit(deviceInfo.ip);
    if (!rate.allowed) {
      return jsonResponse(
        { ok: false, error: "Too many attempts. Please wait a few minutes and try again." },
        429,
        rate.retryAfterSec ? { "Retry-After": String(rate.retryAfterSec) } : {}
      );
    }

    const bestFit = resolvePreferenceConfig(body.preference);
    const pagePath = String(body.page || "/").slice(0, 160);
    const emailHash = await sha256HexPrefix(email);

    // Enforce first-order eligibility before issuing code
    const firstOrderCheck = await checkFirstOrderEligibility({ email });
    if (!firstOrderCheck.eligible) {
      return jsonResponse(
        {
          ok: false,
          firstOrderIneligible: true,
          error:
            "WELCOME10 is reserved for first-time orders, and our records show a prior order under this email. Use OCTOPUS5 for 5% off orders ₹5,000+!",
        },
        409
      );
    }

    // Handle repeat emails cleanly without sending duplicate welcome emails
    const existingSub = await fsGetDoc(`welcome_subscribers/${emailHash}`).catch(() => ({
      exists: false,
      data: {} as Record<string, unknown>,
    }));

    if (existingSub.exists && existingSub.data.welcomeEmailSent === true) {
      return jsonResponse({
        ok: true,
        code: WELCOME_OFFER_CODE,
        alreadySubscribed: true,
        emailSent: false,
        bestFit,
        message: "You're already on the list! Use WELCOME10 at checkout for 10% off your first order.",
      });
    }

    // Add to Brevo contacts (best-effort) + send welcome email (must succeed cleanly)
    await upsertBrevoWelcomeContact(env, email, bestFit.label);
    const emailRes = await sendWelcomeOfferEmail(env, { email, bestFit });

    if (!emailRes.sent) {
      return jsonResponse(
        {
          ok: false,
          error: "Could not deliver your welcome email right now. Please try again in a moment.",
        },
        502
      );
    }

    const nowIso = new Date().toISOString();
    await fsSetMerge(`welcome_subscribers/${emailHash}`, {
      email,
      preference: bestFit.id,
      preferenceLabel: bestFit.label,
      page: pagePath,
      deviceType: deviceInfo.deviceType,
      country: deviceInfo.country,
      welcomeEmailSent: true,
      code: WELCOME_OFFER_CODE,
      createdAt: nowIso,
      updatedAt: nowIso,
    }).catch(() => {});

    // Notify team via Telegram — non-blocking, failure never blocks customer code response
    const timeIST = formatISTDate();
    const tgText =
      `🎁 *New Welcome Offer Subscriber (${WELCOME_OFFER_CODE})*\n\n` +
      `📧 *Email:* \`${email}\`\n` +
      `✨ *Preference:* ${bestFit.label}\n` +
      `📄 *Page:* ${pagePath}\n` +
      `📱 *Device:* ${deviceInfo.deviceDisplay}\n` +
      `🌐 *IP:* \`${deviceInfo.ip}\`\n` +
      `📍 *Location:* ${deviceInfo.locationDisplay}\n` +
      `⏱ *Time:* ${timeIST}`;

    await sendTelegramMessage(env, tgText).catch(() => false);

    return jsonResponse({
      ok: true,
      code: WELCOME_OFFER_CODE,
      alreadySubscribed: false,
      emailSent: true,
      bestFit,
      message: "WELCOME10 unlocked and sent to your inbox!",
    });
  } catch {
    return jsonResponse(
      { ok: false, error: "Something went wrong. Please try again shortly." },
      500
    );
  }
}

export async function handlePromoValidate(req: Request): Promise<Response> {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      code?: string;
      promoCodes?: unknown;
      items?: RawCartItemInput[];
      deliveryMethod?: string;
      email?: string;
      phone?: string;
      userId?: string;
    };

    const result = await computeVerifiedServerPricing({
      items: body.items || [],
      promoCode: body.code,
      promoCodes: body.promoCodes,
      deliveryMethod: body.deliveryMethod,
      email: body.email,
      phone: body.phone,
      userId: body.userId,
    });

    if (!result.ok) {
      return jsonResponse({
        valid: false,
        code: result.promoCode || String(body.code || "").trim().toUpperCase(),
        error: result.promoError || result.error || "Unable to apply promo code.",
        pricing: {
          subtotal: result.subtotal,
          autoDiscountPercent: result.autoDiscountPercent,
          autoDiscountAmount: result.autoDiscountAmount,
          shippingFee: result.shippingFee,
          finalTotal: result.finalTotal,
        },
      });
    }

    return jsonResponse({
      valid: true,
      code: result.promoCode,
      discountAmount: result.promoDiscountAmount,
      freeShipping: result.promoFreeShipping,
      label: result.promoLabel,
      error: "",
      pricing: {
        subtotal: result.subtotal,
        totalItems: result.totalItems,
        autoDiscountPercent: result.autoDiscountPercent,
        autoDiscountAmount: result.autoDiscountAmount,
        promoDiscountAmount: result.promoDiscountAmount,
        promoFreeShipping: result.promoFreeShipping,
        totalDiscount: result.totalDiscount,
        shippingFee: result.shippingFee,
        finalTotal: result.finalTotal,
      },
    });
  } catch {
    return jsonResponse({ valid: false, error: "Unable to validate coupon right now." }, 500);
  }
}
