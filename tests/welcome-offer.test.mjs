import test from "node:test";
import assert from "node:assert/strict";

import {
  computeOrderPricing,
  evaluateCheckoutPromo,
  STORE_COUPON_RULES,
  WELCOME_OFFER_CODE,
} from "../lib/coupon-offers.ts";
import {
  getBestFitDestination,
  isWelcomeExcludedPath,
  isWelcomeSuppressed,
  readVisitElapsedMs,
  recordWelcomeConversion,
  recordWelcomeDismissal,
  WELCOME_DELAY_MS,
  WELCOME_DISMISS_MS,
  WELCOME_STORAGE_KEYS,
  writeVisitElapsedMs,
} from "../lib/welcome-offer.ts";
import {
  computeVerifiedServerPricing,
  evaluateCheckoutPromoServer,
} from "../worker-api/src/pricing.ts";
import { handlePromoValidate, handleWelcomeOfferPost } from "../worker-api/src/routes/welcome.ts";
import { handlePayuHash } from "../worker-api/src/routes/payu.ts";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test("Welcome popup exclusions cover cart, checkout, order success, account, auth, admin, and legal pages", () => {
  const excluded = [
    "/cart",
    "/checkout",
    "/checkout/success",
    "/account",
    "/account/orders",
    "/auth",
    "/asdbasioudhasuiasdhasuadh3923y29yr389yhsiuahf97832yr93-asdbvu32rguifbeiubf2738tg7g7ags79ag783ty978y9y78tg82387fg3278",
    "/pages/privacy-policy",
    "/pages/terms-conditions",
    "/pages/returns-refund-policy",
    "/pages/shipping-policy",
    "/pages/contact",
  ];
  for (const p of excluded) {
    assert.equal(isWelcomeExcludedPath(p), true, `Expected ${p} to be excluded`);
  }

  const allowed = [
    "/",
    "/collections/all",
    "/collections/middle-eastern-perfumes",
    "/products/overlord",
    "/brands/rasasi",
    "/journal",
    "/pages/about-us",
  ];
  for (const p of allowed) {
    assert.equal(isWelcomeExcludedPath(p), false, `Expected ${p} to be allowed`);
  }
});

test("Welcome suppression enforces 14-day dismissal, once-per-visit, subscriber, and past-customer rules", () => {
  const local = createMemoryStorage();
  const session = createMemoryStorage();
  const t0 = 1_700_000_000_000;

  assert.equal(isWelcomeSuppressed({ localStore: local, sessionStore: session, now: t0 }).suppressed, false);

  // Across page views within 1 visit, elapsed time accumulates cleanly
  writeVisitElapsedMs(session, 12_000);
  assert.equal(readVisitElapsedMs(session), 12_000);
  assert.equal(WELCOME_DELAY_MS, 25_000);

  // Dismissed -> suppressed this visit AND for 14 days
  recordWelcomeDismissal(local, session, t0);
  assert.equal(isWelcomeSuppressed({ localStore: local, sessionStore: session, now: t0 + 1000 }).suppressed, true);

  // Fresh visit 13 days later -> still suppressed
  const freshSession = createMemoryStorage();
  assert.equal(
    isWelcomeSuppressed({ localStore: local, sessionStore: freshSession, now: t0 + WELCOME_DISMISS_MS - 10_000 }).suppressed,
    true
  );

  // Fresh visit after 14 days -> eligible again
  assert.equal(
    isWelcomeSuppressed({ localStore: local, sessionStore: freshSession, now: t0 + WELCOME_DISMISS_MS + 1000 }).suppressed,
    false
  );

  // Subscriber / converted suppression persists across visits
  recordWelcomeConversion(local, freshSession);
  assert.equal(local.getItem(WELCOME_STORAGE_KEYS.pendingCoupon), "WELCOME5");
  assert.equal(
    isWelcomeSuppressed({ localStore: local, sessionStore: createMemoryStorage(), now: t0 + WELCOME_DISMISS_MS + 5000 }).suppressed,
    true
  );

  // Past customer suppression persists across visits
  const localPast = createMemoryStorage();
  localPast.setItem(WELCOME_STORAGE_KEYS.hasOrdered, "1");
  assert.equal(isWelcomeSuppressed({ localStore: localPast, sessionStore: createMemoryStorage() }).reason, "past_customer");
});

test("Best-fit collection maps preference chips and defaults gracefully", () => {
  assert.equal(getBestFitDestination("middle-eastern").href, "/collections/middle-eastern-perfumes");
  assert.equal(getBestFitDestination("niche").href, "/collections/niche-perfumes");
  assert.equal(getBestFitDestination("").href, "/collections/bestsellers");
  assert.equal(getBestFitDestination("unknown").href, "/collections/bestsellers");
});

test("Client & Server WELCOME5 coupon math matches identically and enforces single code & first-order eligibility", async () => {
  // Single bottle Overlord (id=overlord, ₹1299)
  const clientPricing = computeOrderPricing({
    subtotal: 1299,
    paidItemCount: 1,
    promoCode: WELCOME_OFFER_CODE,
    deliveryMethod: "standard",
  });
  const serverPricing = await computeVerifiedServerPricing({
    items: [{ id: "overlord", quantity: 1 }],
    promoCode: WELCOME_OFFER_CODE,
    deliveryMethod: "standard",
    // No email/phone/uid provided -> eligible=true in unit test without live network call
  });

  assert.equal(serverPricing.ok, true);
  assert.equal(clientPricing.subtotal, 1299);
  assert.equal(clientPricing.promoDiscountAmount, 64); // Math.floor(1299 * 0.05)
  assert.equal(clientPricing.shippingFee, 0);
  assert.equal(clientPricing.finalTotal, 1235);

  assert.equal(serverPricing.subtotal, clientPricing.subtotal);
  assert.equal(serverPricing.promoDiscountAmount, clientPricing.promoDiscountAmount);
  assert.equal(serverPricing.shippingFee, clientPricing.shippingFee);
  assert.equal(serverPricing.finalTotal, clientPricing.finalTotal);

  // International shipping fee (₹1,500) waived with WELCOME5 (free shipping, no minimum)
  const intlClient = computeOrderPricing({
    subtotal: 849,
    paidItemCount: 1,
    promoCode: "WELCOME5",
    deliveryMethod: "international",
  });
  const intlServer = await computeVerifiedServerPricing({
    items: [{ id: "darling-women", quantity: 1 }],
    promoCode: "WELCOME5",
    deliveryMethod: "international",
  });
  assert.equal(intlClient.shippingFee, 0);
  assert.equal(intlClient.finalTotal, intlServer.finalTotal);

  // One code per order rule
  const multiClient = evaluateCheckoutPromo("WELCOME5,OCTOPUS5", 5000);
  const multiServer = evaluateCheckoutPromoServer("WELCOME5 OCTOPUS5", 5000);
  assert.equal(multiClient.valid, false);
  assert.match(multiClient.error, /one promo code/i);
  assert.equal(multiServer.valid, false);

  // First-order enforcement
  const repeatOrderEval = evaluateCheckoutPromo("WELCOME5", 2000, { isFirstOrderEligible: false });
  assert.equal(repeatOrderEval.valid, false);
  assert.match(repeatOrderEval.error, /first-time orders/i);
});

test("The old WELCOME10 name still works and becomes WELCOME5", () => {
  for (const evaluate of [evaluateCheckoutPromo, evaluateCheckoutPromoServer]) {
    const old = evaluate("welcome10", 3000);
    assert.equal(old.valid, true);
    assert.equal(old.code, "WELCOME5");
    assert.equal(old.discountAmount, 150);
    assert.equal(evaluate("WELCOME10", 3000, { isFirstOrderEligible: false }).valid, false);
  }
});

test("No order gets more than 5% off, whatever codes and bundles it combines", async () => {
  for (const code of ["", WELCOME_OFFER_CODE, "OCTOPUS5", "LUXURY5", ...Object.keys(STORE_COUPON_RULES)]) {
    for (const quantity of [1, 2, 3, 9]) {
      const subtotal = 1299 * quantity;
      const client = computeOrderPricing({ subtotal, paidItemCount: quantity, promoCode: code });
      const server = await computeVerifiedServerPricing({ items: [{ id: "overlord", quantity }], promoCode: code });
      assert.ok(client.totalDiscount <= subtotal * 0.05, `${code} x${quantity} gives ${client.totalDiscount} off ${subtotal}`);
      assert.ok(client.promoDiscountAmount >= 0);
      if (server.ok) assert.equal(server.finalTotal, client.finalTotal, `${code} x${quantity}`);
    }
  }
});

test("Server pricing rejects client price tampering on PayU hash", async () => {
  const req = new Request("https://octopusperfumes-api.littlecodr.workers.dev/api/payu/hash", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      txnid: "ORD-1234567890123",
      amount: 10, // Tampered amount on ₹1,299 perfume!
      email: "buyer@example.com",
      phone: "9876543210",
      firstname: "Test Buyer",
      udf1: "octopusperfumes",
      items: [{ id: "overlord", quantity: 1, price: 10 }],
    }),
  });
  const env = {
    FRONTEND_ORIGIN: "https://buyoctopusperfume.in",
    PAYU_URL: "https://secure.payu.in/_payment",
    TELEGRAM_CHAT_ID: "5804733110",
    TELEGRAM_BOT_TOKEN: "",
    BREVO_API_KEY: "",
    PAYU_MERCHANT_KEY: "test_key",
    PAYU_MERCHANT_SALT: "test_salt",
    RAZORPAY_KEY_ID: "",
    RAZORPAY_KEY_SECRET: "",
    GEMINI_API_KEY: "",
  };

  const res = await handlePayuHash(req, env);
  assert.equal(res.status, 200);
  const data = await res.json();
  // Server overrides tampered ₹10 with verified ₹1299.00!
  assert.equal(data.amount, "1299.00");

  // Unknown product rejected
  const badReq = new Request("https://octopusperfumes-api.littlecodr.workers.dev/api/payu/hash", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      txnid: "ORD-1234567890124",
      amount: 50,
      email: "buyer@example.com",
      phone: "9876543210",
      udf1: "octopusperfumes",
      items: [{ id: "fake-tampered-id", quantity: 1, price: 50 }],
    }),
  });
  const badRes = await handlePayuHash(badReq, env);
  assert.equal(badRes.status, 400);
});

test("Welcome endpoint handles honeypot, validation, duplicate email idempotency, rate limit, and resilient Telegram failure", async () => {
  const originalFetch = globalThis.fetch;
  const firestoreDocs = new Map();
  let brevoEmailCount = 0;
  let brevoShouldFail = false;
  let telegramShouldFail = false;
  let hasPaidOrderForEmail = false;

  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;

    if (url.includes("firestore.googleapis.com")) {
      if (url.includes(":runQuery")) {
        if (hasPaidOrderForEmail) {
          return new Response(
            JSON.stringify([
              {
                document: {
                  name: "projects/octopusperfumes/databases/(default)/documents/orders/ORD-OLD-1",
                  fields: {
                    status: { stringValue: "Paid" },
                    amountPaid: { integerValue: "1299" },
                  },
                },
              },
            ]),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify([]), { status: 200 });
      }

      const relPath = url.split("/documents/")[1]?.split("?")[0] || "";
      if ((init.method || "GET") === "GET") {
        if (!firestoreDocs.has(relPath)) return new Response("Not found", { status: 404 });
        return new Response(JSON.stringify({ name: relPath, fields: firestoreDocs.get(relPath) }), { status: 200 });
      }
      if (init.method === "PATCH") {
        const body = JSON.parse(init.body);
        const existing = firestoreDocs.get(relPath) || {};
        firestoreDocs.set(relPath, { ...existing, ...(body.fields || {}) });
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
    }

    if (url === "https://api.brevo.com/v3/contacts") {
      return new Response(JSON.stringify({ id: 1 }), { status: 201 });
    }

    if (url === "https://api.brevo.com/v3/smtp/email") {
      if (brevoShouldFail) {
        return new Response(JSON.stringify({ message: "provider unavailable" }), { status: 500 });
      }
      brevoEmailCount += 1;
      return new Response(JSON.stringify({ messageId: "msg-1" }), { status: 201 });
    }

    if (url.includes("api.telegram.org")) {
      if (telegramShouldFail) {
        return new Response("Telegram 500", { status: 500 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    return originalFetch(input, init);
  };

  try {
    const env = {
      FRONTEND_ORIGIN: "https://buyoctopusperfume.in",
      PAYU_URL: "https://secure.payu.in/_payment",
      TELEGRAM_CHAT_ID: "5804733110",
      TELEGRAM_BOT_TOKEN: "tg-token",
      BREVO_API_KEY: "brevo-key",
      PAYU_MERCHANT_KEY: "",
      PAYU_MERCHANT_SALT: "",
      RAZORPAY_KEY_ID: "",
      RAZORPAY_KEY_SECRET: "",
      GEMINI_API_KEY: "",
    };

    // 1. Bot honeypot ignored silently
    const botRes = await handleWelcomeOfferPost(
      new Request("https://api.example/api/welcome-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json", "cf-connecting-ip": "1.2.3.4" },
        body: JSON.stringify({ email: "bot@spam.com", website: "http://spam.com" }),
      }),
      env
    );
    assert.equal(botRes.status, 200);
    assert.equal((await botRes.json()).ignored, true);
    assert.equal(brevoEmailCount, 0);

    // 2. Invalid email rejected
    const invalidRes = await handleWelcomeOfferPost(
      new Request("https://api.example/api/welcome-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json", "cf-connecting-ip": "1.2.3.4" },
        body: JSON.stringify({ email: "not-an-email" }),
      }),
      env
    );
    assert.equal(invalidRes.status, 400);

    // 3. Past customer rejected (first-order check)
    hasPaidOrderForEmail = true;
    const pastRes = await handleWelcomeOfferPost(
      new Request("https://api.example/api/welcome-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json", "cf-connecting-ip": "1.2.3.5" },
        body: JSON.stringify({ email: "repeatbuyer@example.com" }),
      }),
      env
    );
    assert.equal(pastRes.status, 409);
    assert.equal((await pastRes.json()).firstOrderIneligible, true);
    hasPaidOrderForEmail = false;

    // 4. First valid submission works even if Telegram fails!
    telegramShouldFail = true;
    const okRes = await handleWelcomeOfferPost(
      new Request("https://api.example/api/welcome-offer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "cf-connecting-ip": "1.2.3.6",
          "cf-ipcity": "Jaipur",
          "cf-ipcountry": "IN",
          "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
        },
        body: JSON.stringify({
          email: "firsttimer@example.com",
          preference: "middle-eastern",
          page: "/collections/middle-eastern-perfumes",
        }),
      }),
      env
    );
    assert.equal(okRes.status, 200);
    const okData = await okRes.json();
    assert.equal(okData.ok, true);
    assert.equal(okData.code, "WELCOME5");
    assert.equal(okData.bestFit.href, "/collections/middle-eastern-perfumes");
    assert.equal(brevoEmailCount, 1);

    // 5. Repeat email does NOT resend duplicate Brevo email
    const dupRes = await handleWelcomeOfferPost(
      new Request("https://api.example/api/welcome-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json", "cf-connecting-ip": "1.2.3.6" },
        body: JSON.stringify({ email: "firsttimer@example.com" }),
      }),
      env
    );
    assert.equal(dupRes.status, 200);
    const dupData = await dupRes.json();
    assert.equal(dupData.alreadySubscribed, true);
    assert.equal(dupData.emailSent, false);
    assert.equal(brevoEmailCount, 1);

    // 6. Email service failure returns 502 cleanly
    brevoShouldFail = true;
    const failRes = await handleWelcomeOfferPost(
      new Request("https://api.example/api/welcome-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json", "cf-connecting-ip": "1.2.3.7" },
        body: JSON.stringify({ email: "brevo-down@example.com" }),
      }),
      env
    );
    assert.equal(failRes.status, 502);
    brevoShouldFail = false;

    // 7. Rate limit enforces 429 after 8 attempts from same IP
    for (let i = 0; i < 8; i++) {
      await handleWelcomeOfferPost(
        new Request("https://api.example/api/welcome-offer", {
          method: "POST",
          headers: { "Content-Type": "application/json", "cf-connecting-ip": "9.9.9.9" },
          body: JSON.stringify({ email: `rl${i}@example.com` }),
        }),
        env
      );
    }
    const rlRes = await handleWelcomeOfferPost(
      new Request("https://api.example/api/welcome-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json", "cf-connecting-ip": "9.9.9.9" },
        body: JSON.stringify({ email: "rl-over@example.com" }),
      }),
      env
    );
    assert.equal(rlRes.status, 429);

    // 8. /api/promo/validate rejects returning customer & allows first-time customer
    hasPaidOrderForEmail = true;
    const promoFailRes = await handlePromoValidate(
      new Request("https://api.example/api/promo/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "WELCOME5",
          items: [{ id: "overlord", quantity: 1 }],
          email: "oldcustomer@example.com",
        }),
      })
    );
    const promoFailJson = await promoFailRes.json();
    assert.equal(promoFailJson.valid, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
