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
  const shopUrl = `https://buyoctopusperfume.in${shopPath}?utm_source=welcome_email&utm_medium=email&utm_campaign=welcome10`;
  const prefNote =
    params.bestFit.id !== "bestsellers"
      ? `Curated for your taste: <strong>${escapeHtml(params.bestFit.label)}</strong>.`
      : `Explore 16,400+ authentic Designer, Niche &amp; Middle Eastern fragrances.`;

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:24px 14px;background-color:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#242424;line-height:1.6;">
  <div style="max-width:580px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E8E6E1;border-radius:10px;overflow:hidden;">
    <div style="background-color:#1F1D1B;padding:26px 28px;border-bottom:3px solid #9A7953;text-align:center;">
      <div style="font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:#D4AF7A;font-weight:700;">OCTOPUS PERFUMES INDIA</div>
      <h1 style="margin:10px 0 0;font-family:Georgia,serif;font-size:24px;font-weight:600;color:#FFFFFF;">Welcome to Your Private Invitation</h1>
      <div style="margin-top:6px;font-size:13px;color:#C8C2B8;">10% Off Your First Order + Free Shipping (No Minimum)</div>
    </div>

    <div style="padding:28px;">
      <p style="margin:0 0 14px;font-size:14.5px;color:#242424;">
        Thank you for joining <strong>Octopus Perfumes</strong>. Your exclusive welcome privilege is ready for checkout.
      </p>

      <div style="background-color:#F7F6F3;border:1px dashed #9A7953;border-radius:8px;padding:18px 16px;text-align:center;margin:18px 0;">
        <div style="font-size:11px;letter-spacing:1.8px;text-transform:uppercase;color:#7F6240;font-weight:700;">Your First-Order Code</div>
        <div style="margin-top:6px;font-family:monospace,Georgia,serif;font-size:26px;font-weight:700;letter-spacing:3px;color:#1F1D1B;">${WELCOME_OFFER_CODE}</div>
        <div style="margin-top:8px;font-size:13px;color:#3E3C38;font-weight:600;">
          10% OFF First Order &middot; Free Pan-India Shipping (No Minimum Cart Value)
        </div>
      </div>

      <p style="margin:0 0 18px;font-size:13.5px;color:#4A4742;text-align:center;">
        ${prefNote} We have also pre-saved <strong>${WELCOME_OFFER_CODE}</strong> in your browser session for effortless checkout.
      </p>

      <div style="text-align:center;margin:22px 0;">
        <a href="${escapeHtml(shopUrl)}" style="display:inline-block;background-color:#1F1D1B;color:#FFFFFF;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;padding:14px 28px;border-radius:6px;">
          ${escapeHtml(params.bestFit.ctaLabel)} &rarr;
        </a>
      </div>

      <div style="background:#FAF9F6;border:1px solid #E8E6E1;border-radius:6px;padding:12px 14px;font-size:12px;color:#5C5954;">
        <strong style="color:#242424;">Offer Terms:</strong>
        <ul style="margin:6px 0 0;padding-left:18px;">
          <li>Valid for <strong>10% off</strong> your first prepaid order with no minimum cart value.</li>
          <li>Includes <strong>free shipping with no minimum</strong> cart value.</li>
          <li>Limit of <strong>one promo code per order</strong> (cannot be combined with other promo codes).</li>
          <li>Plus a complimentary 10ml Naseem Aqua Aqua Parfum decant included in every bag.</li>
        </ul>
      </div>

      <div style="border-top:1px solid #E8E6E1;margin-top:22px;padding-top:14px;font-size:12px;color:#6E6A63;text-align:center;">
        Questions? Email <a href="mailto:support@buyoctopusperfume.in" style="color:#9A7953;text-decoration:none;font-weight:600;">support@buyoctopusperfume.in</a><br />
        Octopus Perfumes &middot; Shri Shanta Sharnam, Tonk, Rajasthan 304022<br />
        <a href="https://buyoctopusperfume.in/pages/privacy-policy" style="color:#777777;text-decoration:underline;">Privacy Policy</a>
      </div>
    </div>
  </div>
</body>
</html>`;

  const textContent = [
    `OCTOPUS PERFUMES INDIA - YOUR WELCOME OFFER`,
    ``,
    `Welcome! Enjoy 10% OFF your first order plus Free Shipping (no minimum cart value).`,
    ``,
    `Use code at checkout: ${WELCOME_OFFER_CODE}`,
    ``,
    `${params.bestFit.ctaLabel}: https://buyoctopusperfume.in${shopPath}`,
    ``,
    `Terms:`,
    `- 10% off first order only`,
    `- Free shipping with no minimum cart value`,
    `- One promo code per order`,
    ``,
    `Support: support@buyoctopusperfume.in`,
    `Privacy Policy: https://buyoctopusperfume.in/pages/privacy-policy`,
  ].join("\n");

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": env.BREVO_API_KEY,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Octopus Perfumes", email: "orders@buyoctopusperfume.in" },
        replyTo: { name: "Octopus Perfumes Concierge", email: "support@buyoctopusperfume.in" },
        to: [{ email: params.email }],
        subject: `Your 10% First-Order Code (${WELCOME_OFFER_CODE}) + Free Shipping — Octopus Perfumes`,
        htmlContent,
        textContent,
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
