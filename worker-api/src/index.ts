import type { Env } from "./types";
import { CORS_HEADERS, jsonResponse } from "./utils";
import {
  handlePayuCallback,
  handlePayuHash,
  handlePayuRedirect,
  handlePayuVerify,
} from "./routes/payu";
import {
  handleRazorpayCreateOrder,
  handleRazorpayVerify,
  handleRazorpayWebhook,
} from "./routes/razorpay";
import { handleCashfreeInit, handleCashfreeVerify } from "./routes/cashfree";
import {
  handleBulkOrder,
  handleCartEvent,
  handleContact,
  handleNewsletter,
  handleOneSignalWelcome,
  handleTrack,
} from "./routes/store";
import { handleChatGet, handleChatPost } from "./routes/chat";
import { handleAdminOverview, handleAdminUserDetail } from "./routes/admin";
import {
  handlePromoValidate,
  handleWelcomeEligibilityGet,
  handleWelcomeOfferPost,
} from "./routes/welcome";

export default {
  async fetch(
    req: Request,
    env: Env,
    ctx: { waitUntil(promise: Promise<unknown>): void }
  ): Promise<Response> {
    void ctx;

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/api/health" && req.method === "GET") {
      return jsonResponse({ ok: true, service: "octopusperfumes-api", runtime: "cloudflare-workers" });
    }

    if (path === "/api/payu/hash" && req.method === "POST") {
      return handlePayuHash(req, env);
    }
    if (path === "/api/payu/callback" && req.method === "POST") {
      return handlePayuCallback(req, env);
    }
    if (path === "/api/payu/verify" && req.method === "POST") {
      return handlePayuVerify(req, env);
    }
    if (path === "/api/payu/redirect" && req.method === "POST") {
      return handlePayuRedirect(req, env);
    }

    if (path === "/api/razorpay/create-order" && req.method === "POST") {
      return handleRazorpayCreateOrder(req, env);
    }
    if (path === "/api/razorpay/verify" && req.method === "POST") {
      return handleRazorpayVerify(req, env);
    }
    if (path === "/api/razorpay/webhook" && req.method === "POST") {
      return handleRazorpayWebhook(req, env);
    }

    if (path === "/api/cashfree/init" && req.method === "POST") {
      return handleCashfreeInit(req, env);
    }
    if (path === "/api/cashfree/verify" && req.method === "POST") {
      return handleCashfreeVerify(req, env);
    }

    if (path === "/api/track" && req.method === "GET") {
      return handleTrack(req, env);
    }
    if (path === "/api/contact" && req.method === "POST") {
      return handleContact(req, env);
    }
    if (path === "/api/bulk-order" && req.method === "POST") {
      return handleBulkOrder(req, env);
    }
    if (path === "/api/newsletter" && req.method === "POST") {
      return handleNewsletter(req, env);
    }
    if (path === "/api/welcome-offer") {
      if (req.method === "GET") return handleWelcomeEligibilityGet(req);
      if (req.method === "POST") return handleWelcomeOfferPost(req, env);
    }
    if (path === "/api/promo/validate" && req.method === "POST") {
      return handlePromoValidate(req);
    }
    if (path === "/api/cart/event" && req.method === "POST") {
      return handleCartEvent(req, env);
    }
    if (path === "/api/onesignal/welcome" && req.method === "POST") {
      return handleOneSignalWelcome(req, env);
    }

    if (path === "/api/chat") {
      if (req.method === "GET") return handleChatGet(req);
      if (req.method === "POST") return handleChatPost(req, env);
    }

    if (path === "/api/admin/overview" && req.method === "GET") {
      return handleAdminOverview(req);
    }
    if (path === "/api/admin/user-detail" && req.method === "GET") {
      return handleAdminUserDetail(req);
    }

    return jsonResponse({ error: "Not found" }, 404);
  },
};
