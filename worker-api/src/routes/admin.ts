import { computeOrderTracking, fsGetDoc, fsListCollection, fsRunQuery } from "../firestore";
import { jsonResponse } from "../utils";

const FIREBASE_WEB_API_KEY = "AIzaSyCDrhkAdOlVtMc4j2AsJgOR-7dZ-qyy9b8";
const AUTHORIZED_ADMIN_EMAIL = "littlecodr@gmail.com";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
};

interface VerifiedFirebaseAccount {
  localId: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
}

async function verifyAuthorizedAdmin(req: Request): Promise<
  | { ok: true; account: VerifiedFirebaseAccount }
  | { ok: false; status: number; error: string }
> {
  const authHeader = req.headers.get("Authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1]) {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  const idToken = match[1].trim();
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!res.ok) {
      return { ok: false, status: 401, error: "Session expired or invalid credentials." };
    }

    const data = (await res.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
      }>;
    };

    const user = data.users?.[0];
    const email = String(user?.email || "").trim().toLowerCase();

    if (!user || !email || email !== AUTHORIZED_ADMIN_EMAIL || !user.emailVerified) {
      return {
        ok: false,
        status: 403,
        error: "Access denied. This portal is restricted to authorized administrators.",
      };
    }

    return {
      ok: true,
      account: {
        localId: String(user.localId || ""),
        email,
        emailVerified: Boolean(user.emailVerified),
        displayName: user.displayName,
      },
    };
  } catch {
    return { ok: false, status: 401, error: "Unable to verify session." };
  }
}

function toIsoString(val: unknown, fallback?: string): string {
  if (typeof val === "number" && Number.isFinite(val)) {
    return new Date(val).toISOString();
  }
  if (typeof val === "string" && val.trim()) {
    const d = new Date(val);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  return fallback || new Date(0).toISOString();
}

function toMillis(val: unknown, fallbackIso?: string): number {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim()) {
    const ms = new Date(val).getTime();
    if (!isNaN(ms)) return ms;
  }
  if (fallbackIso) {
    const ms = new Date(fallbackIso).getTime();
    if (!isNaN(ms)) return ms;
  }
  return 0;
}

function getISTDayKey(isoOrMs: string | number): string {
  const d = new Date(isoOrMs);
  if (isNaN(d.getTime())) return "Unknown";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function isOrderPaid(data: Record<string, unknown>): boolean {
  const status = String(data.status || "").toLowerCase();
  const payStatus = String(data.paymentStatus || "").toLowerCase();
  const hasAmountPaidField = data.amountPaid !== undefined && data.amountPaid !== null;
  const amountPaidNum = hasAmountPaidField ? Number(data.amountPaid) : null;
  const hasPaymentProof = Boolean(
    data.paidAt ||
      data.payuId ||
      data.payuTxnId ||
      data.mihpayid ||
      data.bankRefNum ||
      data.razorpayPaymentId ||
      data.paymentMode ||
      data.confirmationEmailSent ||
      data.shiprocketOrderId
  );

  if (
    status === "pending_payment" ||
    status === "abandoned" ||
    status === "failed" ||
    status === "cancelled" ||
    payStatus === "failed"
  ) {
    return false;
  }

  if (amountPaidNum !== null && amountPaidNum <= 0 && !hasPaymentProof) {
    return false;
  }

  if (
    hasPaymentProof ||
    status === "paid" ||
    status.includes("completed") ||
    status.includes("confirmed") ||
    payStatus === "paid" ||
    payStatus === "captured" ||
    payStatus === "success" ||
    (amountPaidNum !== null && amountPaidNum > 0)
  ) {
    return true;
  }

  // Legacy Shiprocket-era orders have neither `amountPaid` nor PayU/Razorpay fields
  return !hasAmountPaidField && (status.includes("processing") || status.includes("shipped") || status.includes("delivery failed"));
}

export async function handleAdminOverview(req: Request): Promise<Response> {
  const auth = await verifyAuthorizedAdmin(req);
  if (!auth.ok) {
    return jsonResponse({ ok: false, error: auth.error }, auth.status, NO_STORE_HEADERS);
  }

  try {
    const [rawOrders, rawUsers, rawCarts, rawChats, rawBulkOrders, rawContacts] = await Promise.all([
      fsListCollection("orders", 300, 4).catch(() => []),
      fsListCollection("users", 300, 4).catch(() => []),
      fsListCollection("cart_sessions", 300, 3).catch(() => []),
      fsListCollection("chat_sessions", 300, 3).catch(() => []),
      fsListCollection("bulk_orders", 200, 2).catch(() => []),
      fsListCollection("contact_inquiries", 200, 2).catch(() => []),
    ]);

    const normalizedOrders = rawOrders
      .map((doc) => {
        const d = doc.data;
        const shipping = (d.shippingDetails || {}) as Record<string, unknown>;
        const items = Array.isArray(d.items) ? d.items : [];
        const createdAtIso = toIsoString(d.createdAt, doc.createTime);
        const createdAtMs = toMillis(d.createdAt, createdAtIso);
        const paid = isOrderPaid(d);
        const total = Number(d.amountPaid ?? d.total ?? d.subtotal ?? 0) || 0;
        const tracking = paid ? computeOrderTracking(new Date(createdAtMs || Date.now())) : null;

        return {
          orderId: String(d.orderId || doc.id),
          userId: String(d.userId || "") || null,
          customerName: String(shipping.name || d.customerName || "Guest").trim(),
          customerEmail: String(shipping.email || d.customerEmail || "").trim().toLowerCase(),
          customerPhone: String(shipping.phone || d.customerPhone || "").trim(),
          address: String(shipping.address || "").trim(),
          city: String(shipping.city || "").trim(),
          state: String(shipping.state || "").trim(),
          zip: String(shipping.zip || "").trim(),
          total,
          subtotal: Number(d.subtotal ?? total) || 0,
          discountAmount: Number(d.discountAmount ?? 0) || 0,
          promoCode: d.promoCode ? String(d.promoCode) : null,
          paymentMethod: String(d.paymentMethod || d.paymentMode || "prepaid"),
          paymentMode: d.paymentMode ? String(d.paymentMode) : null,
          paymentRef: String(d.razorpayPaymentId || d.mihpayid || d.bankRefNum || d.payuTxnId || ""),
          status: String(d.status || (paid ? "Paid" : "pending_payment")),
          paid,
          trackingStatus: tracking?.status || (paid ? "Confirmed" : "Checkout Not Completed"),
          trackingPhase: tracking?.phase || "pending",
          createdAt: createdAtIso,
          createdAtMs,
          items: items.map((it: unknown) => {
            const item = (it || {}) as Record<string, unknown>;
            return {
              id: String(item.id || ""),
              title: String(item.title || item.name || "Perfume"),
              variantTitle: String(item.variantTitle || ""),
              quantity: Number(item.quantity || 1),
              price: Number(item.price || 0),
              image: String(item.image || ""),
            };
          }),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);

    const paidOrders = normalizedOrders.filter((o) => o.paid);
    const pendingOrders = normalizedOrders.filter((o) => !o.paid);

    const totalRevenue = paidOrders.reduce((acc, o) => acc + o.total, 0);
    const pendingCheckoutRevenue = pendingOrders.reduce((acc, o) => acc + o.total, 0);
    const avgOrderValue = paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0;

    // Daily chart (last 30 IST days)
    const dailyMap = new Map<string, { date: string; paidRevenue: number; paidCount: number; pendingCount: number }>();
    const nowMs = Date.now();
    for (let i = 29; i >= 0; i--) {
      const key = getISTDayKey(nowMs - i * 86400000);
      dailyMap.set(key, { date: key, paidRevenue: 0, paidCount: 0, pendingCount: 0 });
    }
    for (const o of normalizedOrders) {
      if (!o.createdAtMs) continue;
      const key = getISTDayKey(o.createdAtMs);
      const bucket = dailyMap.get(key);
      if (!bucket) continue;
      if (o.paid) {
        bucket.paidRevenue += o.total;
        bucket.paidCount += 1;
      } else {
        bucket.pendingCount += 1;
      }
    }

    // Top Selling Perfumes across paid orders
    const productStats = new Map<string, { title: string; units: number; revenue: number; orders: number }>();
    for (const o of paidOrders) {
      for (const item of o.items) {
        if (item.price <= 0 && item.title.toLowerCase().includes("paradox")) continue;
        const key = item.title.trim();
        const existing = productStats.get(key) || { title: key, units: 0, revenue: 0, orders: 0 };
        existing.units += item.quantity;
        existing.revenue += item.price * item.quantity;
        existing.orders += 1;
        productStats.set(key, existing);
      }
    }
    const topProducts = Array.from(productStats.values())
      .sort((a, b) => b.revenue - a.revenue || b.units - a.units)
      .slice(0, 15);

    // City & Payment Breakdown across paid orders
    const cityMap = new Map<string, { city: string; state: string; orders: number; revenue: number }>();
    const paymentMethodMap = new Map<string, { method: string; count: number; revenue: number }>();
    const promoMap = new Map<string, { code: string; count: number; revenue: number }>();

    for (const o of paidOrders) {
      const cityKey = (o.city || o.state || "Unknown").toLowerCase();
      const cityEntry = cityMap.get(cityKey) || {
        city: o.city || "Other",
        state: o.state || "",
        orders: 0,
        revenue: 0,
      };
      cityEntry.orders += 1;
      cityEntry.revenue += o.total;
      cityMap.set(cityKey, cityEntry);

      const pmKey = (o.paymentMode || o.paymentMethod || "prepaid").toUpperCase();
      const pmEntry = paymentMethodMap.get(pmKey) || { method: pmKey, count: 0, revenue: 0 };
      pmEntry.count += 1;
      pmEntry.revenue += o.total;
      paymentMethodMap.set(pmKey, pmEntry);

      if (o.promoCode) {
        const pCode = o.promoCode.toUpperCase();
        const pEntry = promoMap.get(pCode) || { code: pCode, count: 0, revenue: 0 };
        pEntry.count += 1;
        pEntry.revenue += o.total;
        promoMap.set(pCode, pEntry);
      }
    }

    // Cart Sessions
    const normalizedCarts = rawCarts
      .map((doc) => {
        const d = doc.data;
        const deviceInfo = (d.deviceInfo || {}) as Record<string, unknown>;
        const items = Array.isArray(d.items) ? d.items : [];
        const updatedIso = toIsoString(d.updatedAt || d.createdAt, doc.updateTime || doc.createTime);
        const updatedMs = toMillis(d.updatedAt || d.createdAt, updatedIso);
        return {
          sessionId: String(d.sessionId || doc.id),
          status: String(d.status || "browsing"),
          subtotal: Number(d.subtotal || 0),
          totalItems: Number(d.totalItems || items.length || 0),
          lastAddedItem: (d.lastAddedItem || null) as { title?: string; variantTitle?: string; price?: number } | null,
          items: items.map((it: unknown) => {
            const item = (it || {}) as Record<string, unknown>;
            return {
              title: String(item.title || item.name || "Perfume"),
              variantTitle: String(item.variantTitle || ""),
              quantity: Number(item.quantity || 1),
              price: Number(item.price || 0),
            };
          }),
          deviceDisplay: String(deviceInfo.deviceDisplay || "Unknown Device"),
          locationDisplay: String(deviceInfo.locationDisplay || "India"),
          ip: String(deviceInfo.ip || ""),
          updatedAt: updatedIso,
          updatedAtMs: updatedMs,
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);

    const activeOrAbandonedCarts = normalizedCarts.filter((c) => c.totalItems > 0 && c.status !== "converted");
    const abandonedCartValue = activeOrAbandonedCarts.reduce((acc, c) => acc + c.subtotal, 0);

    // Chat Sessions (Ayesha Chatbot)
    const normalizedChats = rawChats
      .map((doc) => {
        const d = doc.data;
        const messages = Array.isArray(d.messages) ? d.messages : [];
        const updatedIso = toIsoString(d.updatedAt, doc.updateTime || doc.createTime);
        const updatedMs = Number(d.updatedAtMs || 0) || toMillis(d.updatedAt, updatedIso);
        return {
          sessionId: String(d.sessionId || doc.id),
          userId: d.userId ? String(d.userId) : null,
          userEmail: d.userEmail ? String(d.userEmail).toLowerCase() : null,
          userName: d.userName ? String(d.userName) : null,
          messageCount: Number(d.messageCount || messages.length || 0),
          lastMessage: String(d.lastMessage || ""),
          lastMessageRole: String(d.lastMessageRole || ""),
          updatedAt: updatedIso,
          updatedAtIST: String(d.updatedAtIST || ""),
          updatedAtMs: updatedMs,
          messages: messages.map((m: unknown) => {
            const msg = (m || {}) as Record<string, unknown>;
            return {
              role: String(msg.role || "user"),
              content: String(msg.content || ""),
            };
          }),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);

    // Customer Profiles Directory (merge `users` + order activity + chat activity)
    interface ProfileAccum {
      key: string;
      uid: string | null;
      name: string;
      email: string;
      phone: string;
      address: string;
      city: string;
      state: string;
      zip: string;
      isAnonymous: boolean;
      createdAt: string;
      updatedAt: string;
      lastSeenMs: number;
      paidOrdersCount: number;
      pendingOrdersCount: number;
      totalSpent: number;
      chatSessionsCount: number;
      chatMessagesCount: number;
      rawFirestoreProfile: Record<string, unknown> | null;
    }

    const profileMap = new Map<string, ProfileAccum>();

    const getOrCreateProfile = (uid: string | null, email: string): ProfileAccum => {
      const cleanEmail = email.trim().toLowerCase();
      const mapKey = cleanEmail ? `email:${cleanEmail}` : `uid:${uid || "unknown"}`;
      let entry = profileMap.get(mapKey);
      if (!entry && uid) {
        // Check if already indexed under uid:
        entry = profileMap.get(`uid:${uid}`);
        if (entry && cleanEmail) {
          profileMap.delete(`uid:${uid}`);
          entry.key = mapKey;
          entry.email = cleanEmail;
          profileMap.set(mapKey, entry);
        }
      }
      if (!entry) {
        entry = {
          key: mapKey,
          uid,
          name: "",
          email: cleanEmail,
          phone: "",
          address: "",
          city: "",
          state: "",
          zip: "",
          isAnonymous: !cleanEmail,
          createdAt: "",
          updatedAt: "",
          lastSeenMs: 0,
          paidOrdersCount: 0,
          pendingOrdersCount: 0,
          totalSpent: 0,
          chatSessionsCount: 0,
          chatMessagesCount: 0,
          rawFirestoreProfile: null,
        };
        profileMap.set(mapKey, entry);
      }
      return entry;
    };

    for (const u of rawUsers) {
      const d = u.data;
      const uid = u.id;
      const email = String(d.email || "").trim().toLowerCase();
      const p = getOrCreateProfile(uid, email);
      p.uid = uid;
      if (!p.name && d.name) p.name = String(d.name);
      if (!p.phone && d.phone) p.phone = String(d.phone);
      if (!p.address && d.address) p.address = String(d.address);
      if (!p.city && d.city) p.city = String(d.city);
      if (!p.state && d.state) p.state = String(d.state);
      if (!p.zip && d.zip) p.zip = String(d.zip);
      p.isAnonymous = Boolean(d.isAnonymous) && !email;
      p.createdAt = toIsoString(d.createdAt, u.createTime);
      p.updatedAt = toIsoString(d.updatedAt, u.updateTime);
      p.lastSeenMs = Math.max(p.lastSeenMs, toMillis(d.updatedAt || d.createdAt, p.updatedAt || p.createdAt));
      p.rawFirestoreProfile = d;
    }

    for (const o of normalizedOrders) {
      if (!o.customerEmail && !o.userId) continue;
      const p = getOrCreateProfile(o.userId, o.customerEmail);
      if (!p.uid && o.userId) p.uid = o.userId;
      if (!p.name && o.customerName) p.name = o.customerName;
      if (!p.phone && o.customerPhone) p.phone = o.customerPhone;
      if (!p.address && o.address) p.address = o.address;
      if (!p.city && o.city) p.city = o.city;
      if (!p.state && o.state) p.state = o.state;
      if (!p.zip && o.zip) p.zip = o.zip;
      if (o.customerEmail) p.isAnonymous = false;
      p.lastSeenMs = Math.max(p.lastSeenMs, o.createdAtMs);
      if (o.paid) {
        p.paidOrdersCount += 1;
        p.totalSpent += o.total;
      } else {
        p.pendingOrdersCount += 1;
      }
    }

    for (const c of normalizedChats) {
      if (!c.userEmail && !c.userId) continue;
      const p = getOrCreateProfile(c.userId, c.userEmail || "");
      if (!p.uid && c.userId) p.uid = c.userId;
      if (!p.name && c.userName) p.name = c.userName;
      p.chatSessionsCount += 1;
      p.chatMessagesCount += c.messageCount;
      p.lastSeenMs = Math.max(p.lastSeenMs, c.updatedAtMs);
    }

    const profiles = Array.from(profileMap.values()).sort(
      (a, b) =>
        b.totalSpent - a.totalSpent ||
        b.chatMessagesCount - a.chatMessagesCount ||
        b.lastSeenMs - a.lastSeenMs
    );

    const bulkOrders = rawBulkOrders
      .map((doc) => ({ id: doc.id, ...doc.data }))
      .sort((a, b) => toMillis((b as Record<string, unknown>).createdAt) - toMillis((a as Record<string, unknown>).createdAt));

    const contacts = rawContacts
      .map((doc) => ({ id: doc.id, ...doc.data }))
      .sort((a, b) => toMillis((b as Record<string, unknown>).createdAt) - toMillis((a as Record<string, unknown>).createdAt));

    return jsonResponse(
      {
        ok: true,
        admin: {
          email: auth.account.email,
          displayName: auth.account.displayName || "Admin",
        },
        kpis: {
          totalRevenue,
          paidOrdersCount: paidOrders.length,
          avgOrderValue,
          pendingOrdersCount: pendingOrders.length,
          pendingCheckoutRevenue,
          abandonedCartCount: activeOrAbandonedCarts.length,
          abandonedCartValue,
          totalUsersCount: profiles.filter((p) => !p.isAnonymous).length,
          anonymousUsersCount: profiles.filter((p) => p.isAnonymous).length,
          chatSessionsCount: normalizedChats.length,
          bulkOrdersCount: bulkOrders.length,
          contactInquiriesCount: contacts.length,
          conversionRate:
            normalizedCarts.length > 0
              ? Number(((paidOrders.length / normalizedCarts.length) * 100).toFixed(2))
              : 0,
        },
        charts: {
          daily: Array.from(dailyMap.values()),
          topProducts,
          topCities: Array.from(cityMap.values())
            .sort((a, b) => b.revenue - a.revenue || b.orders - a.orders)
            .slice(0, 12),
          paymentMethods: Array.from(paymentMethodMap.values()).sort((a, b) => b.revenue - a.revenue),
          promoUsage: Array.from(promoMap.values()).sort((a, b) => b.count - a.count),
        },
        orders: normalizedOrders.slice(0, 400),
        abandonedCheckouts: pendingOrders.slice(0, 250),
        cartSessions: normalizedCarts.slice(0, 250),
        chats: normalizedChats.slice(0, 250),
        profiles: profiles.slice(0, 500),
        bulkOrders,
        contacts,
      },
      200,
      NO_STORE_HEADERS
    );
  } catch (err) {
    console.error("Admin overview error:", err);
    return jsonResponse(
      { ok: false, error: "Failed to load administration analytics." },
      500,
      NO_STORE_HEADERS
    );
  }
}

export async function handleAdminUserDetail(req: Request): Promise<Response> {
  const auth = await verifyAuthorizedAdmin(req);
  if (!auth.ok) {
    return jsonResponse({ ok: false, error: auth.error }, auth.status, NO_STORE_HEADERS);
  }

  try {
    const url = new URL(req.url);
    const uid = String(url.searchParams.get("uid") || "").trim();
    const email = String(url.searchParams.get("email") || "").trim().toLowerCase();

    if (!uid && !email) {
      return jsonResponse({ ok: false, error: "uid or email parameter is required." }, 400, NO_STORE_HEADERS);
    }

    const [userDoc, userOrdersDocs, userCartDoc, userChatsDocs, userFavouritesDocs] = await Promise.all([
      uid ? fsGetDoc(`users/${uid}`).catch(() => ({ exists: false, data: {} })) : Promise.resolve({ exists: false, data: {} }),
      uid ? fsListCollection(`users/${uid}/orders`, 100, 1).catch(() => []) : Promise.resolve([]),
      uid ? fsGetDoc(`users/${uid}/cart/data`).catch(() => ({ exists: false, data: {} })) : Promise.resolve({ exists: false, data: {} }),
      uid ? fsListCollection(`users/${uid}/chats`, 100, 1).catch(() => []) : Promise.resolve([]),
      uid ? fsListCollection(`users/${uid}/favourites`, 100, 1).catch(() => []) : Promise.resolve([]),
    ]);

    // Also find chat sessions matching userEmail or userId from root `chat_sessions`
    let rootChats: Array<{ id: string; docPath: string; data: Record<string, unknown> }> = [];
    if (uid) {
      rootChats = await fsRunQuery("", {
        from: [{ collectionId: "chat_sessions" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "userId" },
            op: "EQUAL",
            value: { stringValue: uid },
          },
        },
        limit: 50,
      }).catch(() => []);
    } else if (email) {
      rootChats = await fsRunQuery("", {
        from: [{ collectionId: "chat_sessions" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "userEmail" },
            op: "EQUAL",
            value: { stringValue: email },
          },
        },
        limit: 50,
      }).catch(() => []);
    }

    const mergedChatsMap = new Map<string, Record<string, unknown>>();
    for (const c of [...userChatsDocs, ...rootChats]) {
      const sid = String(c.data.sessionId || c.id);
      const existing = mergedChatsMap.get(sid);
      const msgLen = Array.isArray(c.data.messages) ? c.data.messages.length : 0;
      const existingLen = existing && Array.isArray(existing.messages) ? existing.messages.length : -1;
      if (!existing || msgLen > existingLen) {
        mergedChatsMap.set(sid, { sessionId: sid, ...c.data });
      }
    }

    return jsonResponse(
      {
        ok: true,
        uid: uid || null,
        email: email || (userDoc.data?.email ? String(userDoc.data.email) : null),
        profile: userDoc.exists ? userDoc.data : null,
        userOrders: userOrdersDocs.map((d) => ({ id: d.id, ...d.data })),
        savedCart: userCartDoc.exists ? userCartDoc.data : null,
        favourites: userFavouritesDocs.map((d) => ({ id: d.id, ...d.data })),
        chats: Array.from(mergedChatsMap.values()).sort(
          (a, b) => Number(b.updatedAtMs || 0) - Number(a.updatedAtMs || 0)
        ),
      },
      200,
      NO_STORE_HEADERS
    );
  } catch (err) {
    console.error("Admin user detail error:", err);
    return jsonResponse(
      { ok: false, error: "Failed to load user details." },
      500,
      NO_STORE_HEADERS
    );
  }
}
