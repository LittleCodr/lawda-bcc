"use client";

import { useState, useEffect, useCallback, FormEvent } from "react";
import {
  ShieldAlert,
  Lock,
  LogOut,
  RefreshCw,
  TrendingUp,
  ShoppingBag,
  ShoppingCart,
  Users,
  MessageSquare,
  Package,
  Download,
  Search,
  X,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Loader2,
  Eye,
  Database,
  CheckCircle2,
  AlertTriangle,
} from "@/components/icons";
import { useAuth } from "@/lib/auth-context";
import { apiUrl } from "@/lib/api";

type TabId =
  | "overview"
  | "orders"
  | "abandoned"
  | "profiles"
  | "chats"
  | "leads";

interface OrderItem {
  id?: string;
  title: string;
  variantTitle?: string;
  quantity: number;
  price: number;
  image?: string;
}

interface AdminOrder {
  orderId: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  total: number;
  subtotal: number;
  discountAmount: number;
  promoCode: string | null;
  paymentMethod: string;
  paymentMode: string | null;
  paymentRef: string;
  status: string;
  paid: boolean;
  trackingStatus: string;
  trackingPhase: string;
  createdAt: string;
  createdAtMs: number;
  items: OrderItem[];
}

interface CartSession {
  sessionId: string;
  status: string;
  subtotal: number;
  totalItems: number;
  lastAddedItem: { title?: string; variantTitle?: string; price?: number } | null;
  items: Array<{ title: string; variantTitle?: string; quantity: number; price: number }>;
  deviceDisplay: string;
  locationDisplay: string;
  ip: string;
  updatedAt: string;
  updatedAtMs: number;
}

interface ChatMessage {
  role: string;
  content: string;
}

interface ChatSession {
  sessionId: string;
  userId: string | null;
  userEmail: string | null;
  userName: string | null;
  messageCount: number;
  lastMessage: string;
  lastMessageRole: string;
  updatedAt: string;
  updatedAtIST: string;
  updatedAtMs: number;
  messages: ChatMessage[];
}

interface CustomerProfile {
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

interface AdminOverviewData {
  ok: boolean;
  admin: { email: string; displayName: string };
  kpis: {
    totalRevenue: number;
    paidOrdersCount: number;
    avgOrderValue: number;
    pendingOrdersCount: number;
    pendingCheckoutRevenue: number;
    abandonedCartCount: number;
    abandonedCartValue: number;
    totalUsersCount: number;
    anonymousUsersCount: number;
    chatSessionsCount: number;
    bulkOrdersCount: number;
    contactInquiriesCount: number;
    conversionRate: number;
  };
  charts: {
    daily: Array<{ date: string; paidRevenue: number; paidCount: number; pendingCount: number }>;
    topProducts: Array<{ title: string; units: number; revenue: number; orders: number }>;
    topCities: Array<{ city: string; state: string; orders: number; revenue: number }>;
    paymentMethods: Array<{ method: string; count: number; revenue: number }>;
    promoUsage: Array<{ code: string; count: number; revenue: number }>;
  };
  orders: AdminOrder[];
  abandonedCheckouts: AdminOrder[];
  cartSessions: CartSession[];
  chats: ChatSession[];
  profiles: CustomerProfile[];
  bulkOrders: Array<Record<string, unknown>>;
  contacts: Array<Record<string, unknown>>;
}

interface UserDetailResponse {
  ok: boolean;
  uid: string | null;
  email: string | null;
  profile: Record<string, unknown> | null;
  userOrders: Array<Record<string, unknown>>;
  savedCart: Record<string, unknown> | null;
  favourites: Array<Record<string, unknown>>;
  chats: Array<{
    sessionId?: string;
    updatedAt?: string;
    updatedAtIST?: string;
    messages?: ChatMessage[];
  }>;
}

function formatInr(n: number) {
  return `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
}

function formatTime(isoOrMs: string | number | undefined) {
  if (!isoOrMs) return "—";
  const d = new Date(isoOrMs);
  if (isNaN(d.getTime()) || d.getTime() === 0) return "—";
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: unknown) => {
    const s = typeof val === "object" && val !== null ? JSON.stringify(val) : String(val ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminPortalClient() {
  const { user, loading: authLoading, loginWithGoogle, loginWithEmail, logout } = useAuth();

  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [dataLoading, setDataLoading] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState<"all" | "paid" | "pending">("all");
  const [profileFilter, setProfileFilter] = useState<"all" | "registered" | "buyers" | "with_chats">("all");
  const [includeAnonymous, setIncludeAnonymous] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [selectedChat, setSelectedChat] = useState<ChatSession | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<CustomerProfile | null>(null);
  const [userDetailLoading, setUserDetailLoading] = useState(false);
  const [userDetail, setUserDetail] = useState<UserDetailResponse | null>(null);

  const fetchOverview = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    setApiError(null);
    setAccessDenied(false);
    try {
      const token = await user.getIdToken();
      const res = await fetch(apiUrl("/api/admin/overview"), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as Partial<AdminOverviewData> & {
        error?: string;
      };
      if (res.status === 401 || res.status === 403) {
        setAccessDenied(true);
        setOverview(null);
        setApiError(json.error || "Access denied.");
        return;
      }
      if (!res.ok || !json.ok) {
        setApiError(json.error || "Unable to fetch console metrics.");
        return;
      }
      setOverview(json as AdminOverviewData);
    } catch {
      setApiError("Network error while connecting to operations gateway.");
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && user) {
      fetchOverview();
    } else if (!authLoading && !user) {
      setOverview(null);
      setAccessDenied(false);
    }
  }, [authLoading, user, fetchOverview]);

  async function openCustomerInspector(profile: CustomerProfile) {
    setSelectedProfile(profile);
    setUserDetail(null);
    if (!user) return;
    setUserDetailLoading(true);
    try {
      const token = await user.getIdToken();
      const params = new URLSearchParams();
      if (profile.uid) params.set("uid", profile.uid);
      if (profile.email) params.set("email", profile.email);
      const res = await fetch(apiUrl(`/api/admin/user-detail?${params.toString()}`), {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const detail = (await res.json()) as UserDetailResponse;
        setUserDetail(detail);
      }
    } finally {
      setUserDetailLoading(false);
    }
  }

  function inspectByEmailOrUid(email: string | null, uid: string | null, fallbackName?: string) {
    if (!overview) return;
    const cleanEmail = (email || "").trim().toLowerCase();
    const match =
      overview.profiles.find(
        (p) => (cleanEmail && p.email === cleanEmail) || (uid && p.uid === uid)
      ) || {
        key: cleanEmail ? `email:${cleanEmail}` : `uid:${uid || "unknown"}`,
        uid,
        name: fallbackName || cleanEmail || uid || "Guest User",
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
    openCustomerInspector(match);
  }

  async function handleEmailSignIn(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setSigningIn(true);
    try {
      await loginWithEmail(emailInput.trim(), passwordInput);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSigningIn(false);
    }
  }

  async function handleGoogleSignIn() {
    setAuthError(null);
    setSigningIn(true);
    try {
      await loginWithGoogle();
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Sign-in cancelled or failed.");
    } finally {
      setSigningIn(false);
    }
  }

  // 1. Auth Loading
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0D0C0B] text-white flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm text-[#C8C2B8]">
          <Loader2 size={18} className="animate-spin text-[#D4AF7A]" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  // 2. Authwall (Unauthenticated)
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0D0C0B] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-[#2B2620] bg-[#161412] p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#25201A] border border-[#9A7953]/40 flex items-center justify-center text-[#D4AF7A]">
              <Lock size={18} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9A7953]">
                Restricted Console
              </p>
              <h1 className="font-serif text-xl font-semibold text-white">
                Administrator Sign In
              </h1>
            </div>
          </div>

          <p className="text-xs text-[#9E978D] mb-6 leading-relaxed">
            Access to this operations dashboard requires verified administrator credentials. Unauthorized sign-in attempts are denied.
          </p>

          {authError && (
            <div className="mb-4 rounded-xl border border-red-900/60 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-300">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleSignIn}
            className="w-full rounded-xl bg-white text-[#141210] hover:bg-[#EFECE6] py-3 px-4 text-xs font-bold uppercase tracking-[0.12em] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {signingIn ? <Loader2 size={15} className="animate-spin" /> : null}
            <span>Continue with Authorized Google Account</span>
          </button>

          <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-[#6E685F]">
            <span className="h-px flex-1 bg-[#2A2520]" />
            <span>Or Email Credentials</span>
            <span className="h-px flex-1 bg-[#2A2520]" />
          </div>

          <form onSubmit={handleEmailSignIn} className="space-y-3.5">
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="Administrator email"
              className="w-full rounded-xl border border-[#2D2822] bg-[#100E0D] px-4 py-3 text-sm text-white placeholder:text-[#6E685F] focus:border-[#9A7953] focus:outline-none"
            />
            <input
              type="password"
              required
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Password"
              className="w-full rounded-xl border border-[#2D2822] bg-[#100E0D] px-4 py-3 text-sm text-white placeholder:text-[#6E685F] focus:border-[#9A7953] focus:outline-none"
            />
            <button
              type="submit"
              disabled={signingIn}
              className="w-full rounded-xl bg-[#9A7953] hover:bg-[#B08D63] text-white py-3 text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-60"
            >
              {signingIn ? "Signing In..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 3. Access Denied (Authenticated as wrong account - zero mention of required email)
  if (accessDenied) {
    return (
      <div className="min-h-screen bg-[#0D0C0B] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-red-900/40 bg-[#161212] p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-red-950/60 border border-red-800/50 flex items-center justify-center text-red-400">
            <ShieldAlert size={24} />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-white mb-2">
            Access Denied (403)
          </h1>
          <p className="text-xs text-[#A89E96] mb-6 leading-relaxed">
            {apiError || "This account is not permitted to access this restricted operations console."}
          </p>
          <button
            type="button"
            onClick={async () => {
              await logout();
              setAccessDenied(false);
              setApiError(null);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-white hover:text-[#141210] transition-colors cursor-pointer"
          >
            <LogOut size={14} />
            <span>Sign Out &amp; Switch Account</span>
          </button>
        </div>
      </div>
    );
  }

  // 4. Initial Dashboard Load
  if (dataLoading && !overview) {
    return (
      <div className="min-h-screen bg-[#0D0C0B] text-white flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={24} className="animate-spin text-[#D4AF7A]" />
          <p className="text-xs uppercase tracking-[0.18em] text-[#C8C2B8]">
            Loading Store Analytics, Orders, Carts &amp; Chats...
          </p>
        </div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="min-h-screen bg-[#0D0C0B] text-white flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-4">
          <AlertTriangle size={28} className="mx-auto text-amber-400" />
          <p className="text-sm text-[#E8E6E1]">{apiError || "Unable to load dashboard."}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={fetchOverview}
              className="rounded-lg bg-[#9A7953] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="rounded-lg border border-white/20 px-4 py-2 text-xs text-white cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const q = searchQuery.trim().toLowerCase();

  const filteredOrders = overview.orders.filter((o) => {
    if (orderFilter === "paid" && !o.paid) return false;
    if (orderFilter === "pending" && o.paid) return false;
    if (!q) return true;
    return (
      o.orderId.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q) ||
      o.city.toLowerCase().includes(q) ||
      o.items.some((i) => i.title.toLowerCase().includes(q))
    );
  });

  const filteredProfiles = overview.profiles.filter((p) => {
    if (!includeAnonymous && p.isAnonymous && p.chatMessagesCount === 0 && p.paidOrdersCount === 0) {
      return false;
    }
    if (profileFilter === "registered" && p.isAnonymous) return false;
    if (profileFilter === "buyers" && p.paidOrdersCount === 0) return false;
    if (profileFilter === "with_chats" && p.chatSessionsCount === 0) return false;
    if (!q) return true;
    return (
      (p.name || "").toLowerCase().includes(q) ||
      (p.email || "").toLowerCase().includes(q) ||
      (p.phone || "").toLowerCase().includes(q) ||
      (p.uid || "").toLowerCase().includes(q) ||
      (p.city || "").toLowerCase().includes(q)
    );
  });

  const filteredChats = overview.chats.filter((c) => {
    if (!q) return true;
    return (
      (c.userName || "").toLowerCase().includes(q) ||
      (c.userEmail || "").toLowerCase().includes(q) ||
      (c.userId || "").toLowerCase().includes(q) ||
      (c.lastMessage || "").toLowerCase().includes(q) ||
      c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  });

  const maxDailyRevenue = Math.max(1, ...overview.charts.daily.map((d) => d.paidRevenue));

  return (
    <div className="min-h-screen bg-[#0F0E0D] text-[#EAE6DF]">
      {/* Sticky Console Topbar */}
      <header className="sticky top-0 z-30 border-b border-[#26231E] bg-[#141210]/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#9A7953]/20 border border-[#9A7953]/50 flex items-center justify-center text-[#D4AF7A]">
              <Database size={17} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9A7953]">
                Executive Operations Console
              </p>
              <h1 className="font-serif text-lg sm:text-xl font-semibold text-white">
                Octopus Perfumes Analytics &amp; CRM
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative hidden md:block">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#857F76]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search order, email, phone, user, chat..."
                className="w-72 rounded-lg border border-[#2C2822] bg-[#0D0C0B] pl-9 pr-3 py-2 text-xs text-white placeholder:text-[#706A61] focus:border-[#9A7953] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={fetchOverview}
              disabled={dataLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E2A24] bg-[#1C1A17] px-3 py-2 text-xs font-semibold text-[#E8E6E1] hover:border-[#9A7953] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={dataLoading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E2A24] bg-[#1C1A17] px-3 py-2 text-xs font-semibold text-[#C8C2B8] hover:text-white hover:border-red-500/50 cursor-pointer"
            >
              <LogOut size={13} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto border-t border-[#1E1B18]">
          {[
            { id: "overview", label: "Overview & Analytics", icon: TrendingUp },
            { id: "orders", label: `Orders (${overview.orders.length})`, icon: ShoppingBag },
            {
              id: "abandoned",
              label: `Abandoned Carts (${overview.kpis.pendingOrdersCount + overview.kpis.abandonedCartCount})`,
              icon: ShoppingCart,
            },
            { id: "profiles", label: `Customers & Profiles (${overview.profiles.length})`, icon: Users },
            { id: "chats", label: `Ayesha Chats (${overview.chats.length})`, icon: MessageSquare },
            {
              id: "leads",
              label: `Bulk & Contact (${overview.bulkOrders.length + overview.contacts.length})`,
              icon: Package,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as TabId)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "border-[#D4AF7A] text-[#D4AF7A] bg-[#1A1714]"
                    : "border-transparent text-[#9E978D] hover:text-white"
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Mobile Search */}
      <div className="md:hidden px-4 pt-4">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#857F76]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order, email, phone, user, chat..."
            className="w-full rounded-lg border border-[#2C2822] bg-[#161412] pl-9 pr-3 py-2.5 text-xs text-white placeholder:text-[#706A61] focus:border-[#9A7953] focus:outline-none"
          />
        </div>
      </div>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* ================= OVERVIEW TAB ================= */}
        {activeTab === "overview" && (
          <>
            {/* KPI Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {
                  label: "Confirmed Sales Revenue",
                  value: formatInr(overview.kpis.totalRevenue),
                  sub: `${overview.kpis.paidOrdersCount} paid orders · AOV ${formatInr(overview.kpis.avgOrderValue)}`,
                  accent: "text-emerald-400",
                },
                {
                  label: "Checkout Drop-Offs (Unpaid)",
                  value: formatInr(overview.kpis.pendingCheckoutRevenue),
                  sub: `${overview.kpis.pendingOrdersCount} customers entered checkout without paying`,
                  accent: "text-amber-400",
                },
                {
                  label: "Abandoned / Active Bags",
                  value: formatInr(overview.kpis.abandonedCartValue),
                  sub: `${overview.kpis.abandonedCartCount} bag sessions · ${overview.kpis.conversionRate}% session-to-order`,
                  accent: "text-[#D4AF7A]",
                },
                {
                  label: "Profiles, Chats & Bulk Leads",
                  value: `${overview.kpis.totalUsersCount} Users`,
                  sub: `${overview.kpis.chatSessionsCount} Ayesha chats · ${overview.kpis.bulkOrdersCount} bulk · ${overview.kpis.contactInquiriesCount} contacts`,
                  accent: "text-sky-400",
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-[#26231E] bg-[#161412] p-5 space-y-1.5"
                >
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9E978D]">
                    {kpi.label}
                  </p>
                  <p className={`text-2xl sm:text-3xl font-bold tabular-nums ${kpi.accent}`}>
                    {kpi.value}
                  </p>
                  <p className="text-xs text-[#857F76] leading-relaxed">{kpi.sub}</p>
                </div>
              ))}
            </div>

            {/* 30-Day Revenue Chart + Top Cities */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 rounded-2xl border border-[#26231E] bg-[#161412] p-5 sm:p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-white">
                      Last 30 Days Revenue &amp; Orders (IST)
                    </h2>
                    <p className="text-xs text-[#857F76]">
                      Gold bars show verified paid daily revenue; hover any bar for breakdown.
                    </p>
                  </div>
                </div>
                <div className="h-52 flex items-end gap-1.5 pt-6 border-b border-[#26231E] pb-2">
                  {overview.charts.daily.map((d) => {
                    const pct = Math.max(4, Math.round((d.paidRevenue / maxDailyRevenue) * 100));
                    return (
                      <div
                        key={d.date}
                        className="group relative flex-1 h-full flex flex-col justify-end items-center"
                      >
                        <div className="hidden group-hover:block absolute -top-12 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap rounded-lg bg-[#090807] border border-[#3B342C] px-2.5 py-1.5 text-[11px] text-white shadow-lg">
                          <strong>{d.date}</strong>: {formatInr(d.paidRevenue)} ({d.paidCount} paid / {d.pendingCount} unpaid)
                        </div>
                        <div
                          style={{ height: `${d.paidRevenue > 0 ? pct : 3}%` }}
                          className={`w-full rounded-t transition-all ${
                            d.paidRevenue > 0
                              ? "bg-gradient-to-t from-[#9A7953] to-[#E2C28E] group-hover:brightness-110"
                              : d.pendingCount > 0
                                ? "bg-amber-500/35"
                                : "bg-[#26231E]"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] text-[#706A61] mt-2">
                  <span>{overview.charts.daily[0]?.date}</span>
                  <span>{overview.charts.daily[Math.floor(overview.charts.daily.length / 2)]?.date}</span>
                  <span>{overview.charts.daily[overview.charts.daily.length - 1]?.date}</span>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl border border-[#26231E] bg-[#161412] p-5 sm:p-6 space-y-4">
                <h2 className="font-serif text-lg font-semibold text-white">
                  Conversion &amp; Payment Mix
                </h2>
                <div className="space-y-3">
                  {overview.charts.paymentMethods.map((pm) => (
                    <div
                      key={pm.method}
                      className="flex items-center justify-between text-xs border-b border-[#221F1A] pb-2"
                    >
                      <span className="font-semibold text-[#E8E6E1]">{pm.method}</span>
                      <span className="text-[#D4AF7A] font-bold">
                        {pm.count} orders · {formatInr(pm.revenue)}
                      </span>
                    </div>
                  ))}
                  {overview.charts.promoUsage.length > 0 && (
                    <div className="pt-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#9A7953] mb-2">
                        Promo Codes Used
                      </p>
                      {overview.charts.promoUsage.map((pr) => (
                        <div key={pr.code} className="flex justify-between text-xs text-[#C8C2B8] py-1">
                          <span className="font-mono">{pr.code}</span>
                          <span>
                            {pr.count}x ({formatInr(pr.revenue)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Top Products + Top Cities */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-2xl border border-[#26231E] bg-[#161412] p-5 sm:p-6">
                <h2 className="font-serif text-lg font-semibold text-white mb-4">
                  Top Selling Perfumes (Paid Orders)
                </h2>
                <div className="space-y-2.5">
                  {overview.charts.topProducts.slice(0, 10).map((p, idx) => (
                    <div
                      key={p.title}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#221F1B] bg-[#12100E] px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[#9A7953] font-bold w-5 shrink-0">#{idx + 1}</span>
                        <span className="text-[#EAE6DF] font-medium truncate">{p.title}</span>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="font-bold text-[#D4AF7A]">{formatInr(p.revenue)}</span>
                        <span className="text-[#857F76] ml-2">({p.units} units)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl border border-[#26231E] bg-[#161412] p-5 sm:p-6">
                <h2 className="font-serif text-lg font-semibold text-white mb-4">
                  Top Buying Cities
                </h2>
                <div className="space-y-2.5">
                  {overview.charts.topCities.map((c) => (
                    <div
                      key={`${c.city}-${c.state}`}
                      className="flex items-center justify-between text-xs border-b border-[#221F1A] pb-2"
                    >
                      <span className="text-[#EAE6DF]">
                        {c.city}
                        {c.state ? `, ${c.state}` : ""}
                      </span>
                      <span className="font-semibold text-[#D4AF7A]">
                        {c.orders} orders · {formatInr(c.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= ORDERS TAB ================= */}
        {activeTab === "orders" && (
          <div className="rounded-2xl border border-[#26231E] bg-[#161412] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#26231E] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {(["all", "paid", "pending"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setOrderFilter(f)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider cursor-pointer ${
                      orderFilter === f
                        ? "bg-[#9A7953] text-white"
                        : "bg-[#1F1C18] text-[#A8A29A] hover:text-white"
                    }`}
                  >
                    {f === "all" ? "All Orders" : f === "paid" ? "Paid Only" : "Unpaid / Dropped"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    "octopus-orders.csv",
                    filteredOrders.map((o) => ({
                      orderId: o.orderId,
                      paid: o.paid,
                      status: o.status,
                      customerName: o.customerName,
                      customerEmail: o.customerEmail,
                      customerPhone: o.customerPhone,
                      city: o.city,
                      state: o.state,
                      zip: o.zip,
                      total: o.total,
                      paymentMethod: o.paymentMode || o.paymentMethod,
                      paymentRef: o.paymentRef,
                      promoCode: o.promoCode || "",
                      items: o.items.map((i) => `${i.title} x${i.quantity}`).join("; "),
                      createdAtIST: formatTime(o.createdAtMs),
                    }))
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#342F28] px-3.5 py-2 text-xs font-semibold text-[#D4AF7A] hover:bg-[#221E1A] cursor-pointer"
              >
                <Download size={13} /> Export CSV ({filteredOrders.length})
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#12100E] text-[#9E978D] uppercase tracking-wider border-b border-[#26231E]">
                  <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Payment / Status</th>
                    <th className="px-4 py-3">Date (IST)</th>
                    <th className="px-4 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#221F1A]">
                  {filteredOrders.map((o) => (
                    <tr key={o.orderId} className="hover:bg-[#1B1815]">
                      <td className="px-4 py-3 font-mono font-semibold text-[#D4AF7A]">
                        {o.orderId}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{o.customerName}</div>
                        <div className="text-[#857F76]">{o.customerEmail || "—"}</div>
                        <div className="text-[#857F76]">{o.customerPhone} · {o.city}</div>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        {o.items.slice(0, 2).map((it, i) => (
                          <div key={i} className="truncate text-[#E8E6E1]">
                            {it.quantity}x {it.title}
                          </div>
                        ))}
                        {o.items.length > 2 && (
                          <span className="text-[11px] text-[#9A7953]">+{o.items.length - 2} more</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-white whitespace-nowrap">
                        {formatInr(o.total)}
                        {o.promoCode && (
                          <div className="text-[10px] font-mono text-emerald-400">{o.promoCode}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            o.paid
                              ? "bg-emerald-950 text-emerald-300 border border-emerald-800/50"
                              : "bg-amber-950 text-amber-300 border border-amber-800/50"
                          }`}
                        >
                          {o.paid ? "PAID" : "PENDING DROP-OFF"}
                        </span>
                        <div className="text-[11px] text-[#857F76] mt-1">{o.trackingStatus}</div>
                      </td>
                      <td className="px-4 py-3 text-[#9E978D] whitespace-nowrap">
                        {formatTime(o.createdAtMs)}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          className="rounded-lg border border-[#342F28] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:border-[#D4AF7A] cursor-pointer"
                        >
                          Details
                        </button>
                        {(o.customerEmail || o.userId) && (
                          <button
                            type="button"
                            onClick={() => inspectByEmailOrUid(o.customerEmail, o.userId, o.customerName)}
                            className="rounded-lg bg-[#9A7953]/20 border border-[#9A7953]/40 px-2.5 py-1.5 text-[11px] font-semibold text-[#D4AF7A] hover:bg-[#9A7953] hover:text-white cursor-pointer"
                          >
                            Profile
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= ABANDONED CARTS TAB ================= */}
        {activeTab === "abandoned" && (
          <div className="space-y-6">
            {/* High-Intent Checkout Drop-offs */}
            <div className="rounded-2xl border border-[#26231E] bg-[#161412] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#26231E] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-white">
                    Checkout Drop-offs (Customers With Phone &amp; Email, Unpaid)
                  </h2>
                  <p className="text-xs text-[#857F76]">
                    {overview.abandonedCheckouts.length} incomplete checkouts worth {formatInr(overview.kpis.pendingCheckoutRevenue)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      "octopus-checkout-dropoffs.csv",
                      overview.abandonedCheckouts.map((o) => ({
                        orderId: o.orderId,
                        name: o.customerName,
                        email: o.customerEmail,
                        phone: o.customerPhone,
                        city: o.city,
                        total: o.total,
                        items: o.items.map((i) => `${i.title} x${i.quantity}`).join("; "),
                        createdAtIST: formatTime(o.createdAtMs),
                      }))
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#342F28] px-3 py-1.5 text-xs font-semibold text-[#D4AF7A] cursor-pointer"
                >
                  <Download size={13} /> Export Leads CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#12100E] text-[#9E978D] uppercase tracking-wider border-b border-[#26231E]">
                    <tr>
                      <th className="px-4 py-3">Ref ID</th>
                      <th className="px-4 py-3">Customer Contact</th>
                      <th className="px-4 py-3">Items in Checkout</th>
                      <th className="px-4 py-3">Value</th>
                      <th className="px-4 py-3">Attempted (IST)</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#221F1A]">
                    {overview.abandonedCheckouts
                      .filter(
                        (o) =>
                          !q ||
                          o.customerName.toLowerCase().includes(q) ||
                          o.customerEmail.toLowerCase().includes(q) ||
                          o.customerPhone.includes(q)
                      )
                      .map((o) => (
                        <tr key={o.orderId} className="hover:bg-[#1B1815]">
                          <td className="px-4 py-3 font-mono text-amber-300">{o.orderId}</td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-white">{o.customerName}</div>
                            <div className="text-[#D4AF7A]">{o.customerEmail}</div>
                            <div className="text-[#9E978D]">{o.customerPhone} · {o.city}, {o.state}</div>
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            {o.items.map((it, idx) => (
                              <div key={idx} className="truncate">
                                {it.quantity}x {it.title}
                              </div>
                            ))}
                          </td>
                          <td className="px-4 py-3 font-bold text-amber-300">{formatInr(o.total)}</td>
                          <td className="px-4 py-3 text-[#9E978D] whitespace-nowrap">
                            {formatTime(o.createdAtMs)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                            {o.customerEmail && (
                              <a
                                href={`mailto:${o.customerEmail}?subject=Complete%20your%20Octopus%20Perfumes%20Order%20${encodeURIComponent(o.orderId)}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#342F28] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:border-[#D4AF7A]"
                              >
                                <Mail size={11} /> Email
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => inspectByEmailOrUid(o.customerEmail, o.userId, o.customerName)}
                              className="rounded-lg bg-[#9A7953]/20 border border-[#9A7953]/40 px-2.5 py-1.5 text-[11px] font-semibold text-[#D4AF7A] cursor-pointer"
                            >
                              Profile
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Live & Abandoned Bag Sessions */}
            <div className="rounded-2xl border border-[#26231E] bg-[#161412] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#26231E]">
                <h2 className="font-serif text-lg font-semibold text-white">
                  Cart Sessions (`cart_sessions`)
                </h2>
                <p className="text-xs text-[#857F76]">
                  Real-time bag activity with device metadata, IP, location, and added perfumes.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#12100E] text-[#9E978D] uppercase tracking-wider border-b border-[#26231E]">
                    <tr>
                      <th className="px-4 py-3">Status / Session</th>
                      <th className="px-4 py-3">Items in Bag</th>
                      <th className="px-4 py-3">Subtotal</th>
                      <th className="px-4 py-3">Device &amp; Location</th>
                      <th className="px-4 py-3">Last Active (IST)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#221F1A]">
                    {overview.cartSessions
                      .filter(
                        (c) =>
                          !q ||
                          c.locationDisplay.toLowerCase().includes(q) ||
                          c.deviceDisplay.toLowerCase().includes(q) ||
                          c.items.some((i) => i.title.toLowerCase().includes(q))
                      )
                      .map((c) => (
                        <tr key={c.sessionId} className="hover:bg-[#1B1815]">
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                c.status === "payment_initiated"
                                  ? "bg-amber-950 text-amber-300"
                                  : c.status === "converted"
                                    ? "bg-emerald-950 text-emerald-300"
                                    : "bg-stone-800 text-stone-300"
                              }`}
                            >
                              {c.status}
                            </span>
                            <div className="text-[10px] font-mono text-[#706A61] mt-1">{c.sessionId}</div>
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            {c.items.map((it, idx) => (
                              <div key={idx} className="truncate">
                                {it.quantity}x {it.title}
                              </div>
                            ))}
                          </td>
                          <td className="px-4 py-3 font-bold text-[#D4AF7A]">{formatInr(c.subtotal)}</td>
                          <td className="px-4 py-3">
                            <div className="text-[#EAE6DF]">{c.deviceDisplay}</div>
                            <div className="text-[#857F76]">
                              {c.locationDisplay} {c.ip ? `· ${c.ip}` : ""}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[#9E978D] whitespace-nowrap">
                            {formatTime(c.updatedAtMs)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= CUSTOMERS & PROFILES TAB ================= */}
        {activeTab === "profiles" && (
          <div className="rounded-2xl border border-[#26231E] bg-[#161412] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#26231E] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "all", label: "All Profiles" },
                    { id: "registered", label: "With Email" },
                    { id: "buyers", label: "Paid Buyers" },
                    { id: "with_chats", label: "Has Ayesha Chats" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setProfileFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      profileFilter === f.id
                        ? "bg-[#9A7953] text-white"
                        : "bg-[#1F1C18] text-[#A8A29A] hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
                <label className="ml-2 inline-flex items-center gap-1.5 text-xs text-[#A8A29A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAnonymous}
                    onChange={(e) => setIncludeAnonymous(e.target.checked)}
                    className="accent-[#9A7953]"
                  />
                  <span>Show Anonymous Auth Profiles</span>
                </label>
              </div>
              <span className="text-xs text-[#857F76]">
                Click any row to inspect Firestore doc, orders, cart &amp; Ayesha chats
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#12100E] text-[#9E978D] uppercase tracking-wider border-b border-[#26231E]">
                  <tr>
                    <th className="px-4 py-3">Customer / UID</th>
                    <th className="px-4 py-3">Phone &amp; Location</th>
                    <th className="px-4 py-3">Orders &amp; LTV</th>
                    <th className="px-4 py-3">Ayesha Chats</th>
                    <th className="px-4 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#221F1A]">
                  {filteredProfiles.map((p) => (
                    <tr
                      key={p.key}
                      onClick={() => openCustomerInspector(p)}
                      className="hover:bg-[#1B1815] cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">
                          {p.name || (p.isAnonymous ? "Anonymous Visitor" : "Customer")}
                        </div>
                        <div className="text-[#D4AF7A]">{p.email || "No email"}</div>
                        {p.uid && (
                          <div className="text-[10px] font-mono text-[#706A61]">UID: {p.uid}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[#EAE6DF]">{p.phone || "—"}</div>
                        <div className="text-[#857F76]">
                          {[p.city, p.state, p.zip].filter(Boolean).join(", ") || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-emerald-400">{formatInr(p.totalSpent)}</div>
                        <div className="text-[#857F76]">
                          {p.paidOrdersCount} paid · {p.pendingOrdersCount} dropped
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {p.chatSessionsCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-950/70 border border-sky-800/50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                            <MessageSquare size={11} /> {p.chatSessionsCount} thread(s) · {p.chatMessagesCount} msgs
                          </span>
                        ) : (
                          <span className="text-[#6E685F]">None</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCustomerInspector(p);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#342F28] px-3 py-1.5 text-[11px] font-semibold text-[#D4AF7A] hover:bg-[#9A7953] hover:text-white cursor-pointer"
                        >
                          <Eye size={12} /> Full Profile &amp; Chats
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= AYESHA CHATBOT LOGS TAB ================= */}
        {activeTab === "chats" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl border border-[#26231E] bg-[#161412] overflow-hidden max-h-[75vh] flex flex-col">
              <div className="p-4 border-b border-[#26231E]">
                <h2 className="font-serif text-lg font-semibold text-white">
                  All Ayesha Conversations ({filteredChats.length})
                </h2>
              </div>
              <div className="overflow-y-auto divide-y divide-[#221F1A]">
                {filteredChats.map((c) => {
                  const isSel = selectedChat?.sessionId === c.sessionId;
                  return (
                    <button
                      key={c.sessionId}
                      type="button"
                      onClick={() => setSelectedChat(c)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        isSel ? "bg-[#24201B] border-l-2 border-[#D4AF7A]" : "hover:bg-[#1B1815]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-xs text-white truncate">
                          {c.userName || c.userEmail || `Guest (${c.sessionId.slice(0, 8)})`}
                        </span>
                        <span className="text-[10px] text-[#9A7953] shrink-0">
                          {c.messageCount} msgs
                        </span>
                      </div>
                      {c.userEmail && (
                        <div className="text-[11px] text-[#D4AF7A] mb-1 truncate">{c.userEmail}</div>
                      )}
                      <p className="text-xs text-[#9E978D] line-clamp-2">{c.lastMessage || "—"}</p>
                      <p className="text-[10px] text-[#6E685F] mt-1.5">
                        {c.updatedAtIST || formatTime(c.updatedAtMs)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[#26231E] bg-[#161412] p-5 sm:p-6 min-h-[500px] max-h-[75vh] flex flex-col">
              {selectedChat ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#26231E] mb-4">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-white">
                        {selectedChat.userName || selectedChat.userEmail || "Guest Session"}
                      </h3>
                      <p className="text-xs text-[#857F76] font-mono">
                        Session: {selectedChat.sessionId}
                        {selectedChat.userId ? ` · UID: ${selectedChat.userId}` : ""}
                      </p>
                    </div>
                    {(selectedChat.userEmail || selectedChat.userId) && (
                      <button
                        type="button"
                        onClick={() =>
                          inspectByEmailOrUid(
                            selectedChat.userEmail,
                            selectedChat.userId,
                            selectedChat.userName || undefined
                          )
                        }
                        className="rounded-lg bg-[#9A7953] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#B08D63] cursor-pointer"
                      >
                        Inspect Full Profile
                      </button>
                    )}
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    {selectedChat.messages.map((m, i) => {
                      const isUser = m.role === "user";
                      return (
                        <div
                          key={i}
                          className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                        >
                          <span className="text-[10px] uppercase tracking-wider text-[#706A61] mb-1">
                            {isUser ? "Customer" : "Ayesha Concierge"}
                          </span>
                          <div
                            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                              isUser
                                ? "bg-[#9A7953] text-white"
                                : "bg-[#221F1A] border border-[#322C25] text-[#EAE6DF]"
                            }`}
                          >
                            {m.content}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center text-[#857F76]">
                  <MessageSquare size={32} className="mb-2 opacity-40" />
                  <p className="text-sm">Select any conversation on the left to read the full Ayesha chat transcript.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= BULK ORDERS & CONTACTS TAB ================= */}
        {activeTab === "leads" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#26231E] bg-[#161412] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#26231E]">
                <h2 className="font-serif text-lg font-semibold text-white">
                  Bulk &amp; Corporate Order Inquiries (`bulk_orders`: {overview.bulkOrders.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#12100E] text-[#9E978D] uppercase tracking-wider border-b border-[#26231E]">
                    <tr>
                      <th className="px-4 py-3">Quote ID</th>
                      <th className="px-4 py-3">Buyer / Company</th>
                      <th className="px-4 py-3">Qty &amp; Brands</th>
                      <th className="px-4 py-3">Location &amp; Notes</th>
                      <th className="px-4 py-3">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#221F1A]">
                    {overview.bulkOrders.map((b, idx) => (
                      <tr key={String(b.quoteId || b.id || idx)} className="hover:bg-[#1B1815]">
                        <td className="px-4 py-3 font-mono font-bold text-[#D4AF7A]">
                          {String(b.quoteId || b.id)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-white">{String(b.name || "")}</div>
                          <div className="text-[#D4AF7A]">{String(b.email || "")}</div>
                          <div className="text-[#9E978D]">{String(b.phone || "")}</div>
                          {b.company ? (
                            <div className="text-[11px] text-emerald-300">
                              {String(b.company)} {b.gstin ? `· GSTIN: ${String(b.gstin)}` : ""}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          <div className="font-bold text-white">
                            {String(b.exactQuantity || "")} units ({String(b.quantityTier || "")})
                          </div>
                          <div className="text-[#E8E6E1]">{String(b.preferredBrands || "")}</div>
                          <div className="text-[#857F76]">{String(b.budgetPerUnit || "")} · {String(b.purpose || "")}</div>
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          <div className="text-white">{String(b.cityStatePincode || "")}</div>
                          {b.giftCustomization ? (
                            <div className="text-[#9E978D] mt-0.5">{String(b.giftCustomization)}</div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-[#9E978D] whitespace-nowrap">
                          {String(b.createdAtIST || formatTime(String(b.createdAt || "")))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-[#26231E] bg-[#161412] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#26231E]">
                <h2 className="font-serif text-lg font-semibold text-white">
                  Contact Form Inquiries (`contact_inquiries`: {overview.contacts.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#12100E] text-[#9E978D] uppercase tracking-wider border-b border-[#26231E]">
                    <tr>
                      <th className="px-4 py-3">Ticket</th>
                      <th className="px-4 py-3">Sender</th>
                      <th className="px-4 py-3">Topic &amp; Message</th>
                      <th className="px-4 py-3">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#221F1A]">
                    {overview.contacts.map((c, idx) => (
                      <tr key={String(c.ticketId || c.id || idx)} className="hover:bg-[#1B1815]">
                        <td className="px-4 py-3 font-mono text-[#D4AF7A]">
                          {String(c.ticketId || c.id)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-white">{String(c.name || "")}</div>
                          <div className="text-[#D4AF7A]">{String(c.email || "")}</div>
                          <div className="text-[#9E978D]">{String(c.phone || "")}</div>
                        </td>
                        <td className="px-4 py-3 max-w-md">
                          <div className="font-semibold text-white mb-0.5">{String(c.topic || "")}</div>
                          <div className="text-[#C8C2B8]">{String(c.message || "")}</div>
                          {c.orderId ? (
                            <div className="text-[11px] font-mono text-emerald-400 mt-1">Order: {String(c.orderId)}</div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-[#9E978D] whitespace-nowrap">
                          {String(c.createdAtIST || formatTime(String(c.createdAt || "")))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ================= ORDER INSPECTOR MODAL ================= */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[#2E2A24] bg-[#161412] p-6 max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#26231E] pb-4 mb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7953] font-bold">
                  Order Inspector
                </p>
                <h3 className="font-serif text-xl font-semibold text-white font-mono">
                  #{selectedOrder.orderId}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-lg bg-[#221F1A] text-[#C8C2B8] hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mb-5">
              <div className="rounded-xl bg-[#100E0D] border border-[#221F1A] p-4 space-y-1.5">
                <p className="font-bold uppercase tracking-wider text-[#9A7953]">Customer &amp; Shipping</p>
                <p className="font-semibold text-white">{selectedOrder.customerName}</p>
                <p className="text-[#D4AF7A] flex items-center gap-1.5"><Mail size={12} /> {selectedOrder.customerEmail || "—"}</p>
                <p className="text-[#C8C2B8] flex items-center gap-1.5"><Phone size={12} /> {selectedOrder.customerPhone || "—"}</p>
                <p className="text-[#9E978D] flex items-start gap-1.5">
                  <MapPin size={12} className="shrink-0 mt-0.5" />
                  <span>{[selectedOrder.address, selectedOrder.city, selectedOrder.state, selectedOrder.zip].filter(Boolean).join(", ")}</span>
                </p>
              </div>
              <div className="rounded-xl bg-[#100E0D] border border-[#221F1A] p-4 space-y-1.5">
                <p className="font-bold uppercase tracking-wider text-[#9A7953]">Payment &amp; Status</p>
                <p className="text-white font-bold text-base">{formatInr(selectedOrder.total)}</p>
                <p className="text-[#C8C2B8] flex items-center gap-1.5">
                  <CreditCard size={12} /> {selectedOrder.paymentMode || selectedOrder.paymentMethod}
                </p>
                <p className="text-[#857F76]">Ref: {selectedOrder.paymentRef || "—"}</p>
                <p className="text-emerald-300 font-semibold">{selectedOrder.trackingStatus}</p>
                <p className="text-[#857F76]">{formatTime(selectedOrder.createdAtMs)}</p>
              </div>
            </div>

            <div className="rounded-xl bg-[#100E0D] border border-[#221F1A] p-4 mb-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9A7953] mb-3">Ordered Items</p>
              <div className="divide-y divide-[#221F1A] text-xs">
                {selectedOrder.items.map((it, i) => (
                  <div key={i} className="py-2 flex justify-between gap-3">
                    <div>
                      <p className="text-white font-medium">{it.title}</p>
                      <p className="text-[#857F76]">Qty: {it.quantity} {it.variantTitle ? `· ${it.variantTitle}` : ""}</p>
                    </div>
                    <span className="font-bold text-[#D4AF7A]">{formatInr(it.price * it.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            {(selectedOrder.customerEmail || selectedOrder.userId) && (
              <button
                type="button"
                onClick={() => {
                  const targetOrder = selectedOrder;
                  setSelectedOrder(null);
                  inspectByEmailOrUid(targetOrder.customerEmail, targetOrder.userId, targetOrder.customerName);
                }}
                className="w-full rounded-xl bg-[#9A7953] hover:bg-[#B08D63] py-3 text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
              >
                Open Full Customer Profile, Firestore Data &amp; Ayesha Chats
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================= CUSTOMER 360 INSPECTOR DRAWER ================= */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-3xl bg-[#141210] border-l border-[#2E2A24] h-full overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#26231E] pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7953] font-bold">
                  Customer 360° Firestore Profile + Ayesha Chats
                </p>
                <h3 className="font-serif text-2xl font-semibold text-white">
                  {selectedProfile.name || selectedProfile.email || "Guest User"}
                </h3>
                <p className="text-xs text-[#D4AF7A]">{selectedProfile.email || "No email"} · {selectedProfile.phone || "No phone"}</p>
                {selectedProfile.uid && (
                  <p className="text-[11px] font-mono text-[#706A61] mt-0.5">UID: {selectedProfile.uid}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="p-2 rounded-lg bg-[#221F1A] text-[#C8C2B8] hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {userDetailLoading && (
              <div className="flex items-center gap-2 text-xs text-[#D4AF7A]">
                <Loader2 size={15} className="animate-spin" />
                <span>Loading live Firestore profile, subcollections &amp; Ayesha chats...</span>
              </div>
            )}

            {/* Summary Metrics */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#1C1A17] border border-[#2A2620] p-3">
                <p className="text-[10px] uppercase text-[#857F76]">Total Spent</p>
                <p className="text-lg font-bold text-emerald-400">{formatInr(selectedProfile.totalSpent)}</p>
              </div>
              <div className="rounded-xl bg-[#1C1A17] border border-[#2A2620] p-3">
                <p className="text-[10px] uppercase text-[#857F76]">Paid / Dropped</p>
                <p className="text-lg font-bold text-white">
                  {selectedProfile.paidOrdersCount} / {selectedProfile.pendingOrdersCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#1C1A17] border border-[#2A2620] p-3">
                <p className="text-[10px] uppercase text-[#857F76]">Ayesha Chats</p>
                <p className="text-lg font-bold text-sky-400">
                  {userDetail?.chats?.length ?? selectedProfile.chatSessionsCount}
                </p>
              </div>
            </div>

            {/* Firestore Profile Document + Saved Cart */}
            <div className="rounded-xl bg-[#100E0D] border border-[#26231E] p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#9A7953] flex items-center gap-1.5">
                <CheckCircle2 size={14} /> Raw Firestore Profile (`users/{selectedProfile.uid || "..."}`)
              </h4>
              <pre className="text-[11px] font-mono text-[#D4CFC7] bg-[#090807] rounded-lg p-3 overflow-x-auto max-h-52">
                {JSON.stringify(
                  userDetail?.profile || selectedProfile.rawFirestoreProfile || { note: "Guest / Order-only profile" },
                  null,
                  2
                )}
              </pre>
              {userDetail?.savedCart && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF7A] mb-1.5">
                    Saved Firestore Account Cart (`users/uid/cart/data`)
                  </p>
                  <pre className="text-[11px] font-mono text-[#D4CFC7] bg-[#090807] rounded-lg p-3 overflow-x-auto max-h-40">
                    {JSON.stringify(userDetail.savedCart, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            {/* Customer Orders */}
            <div className="rounded-xl bg-[#100E0D] border border-[#26231E] p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#9A7953] mb-3">
                Orders &amp; Checkout History
              </h4>
              <div className="space-y-2.5 text-xs">
                {overview.orders
                  .filter(
                    (o) =>
                      (selectedProfile.email && o.customerEmail === selectedProfile.email) ||
                      (selectedProfile.uid && o.userId === selectedProfile.uid)
                  )
                  .map((o) => (
                    <div
                      key={o.orderId}
                      className="rounded-lg border border-[#24201B] bg-[#161412] p-3 flex justify-between gap-3"
                    >
                      <div>
                        <p className="font-mono font-bold text-[#D4AF7A]">
                          #{o.orderId}{" "}
                          <span className={o.paid ? "text-emerald-400" : "text-amber-300"}>
                            ({o.paid ? "PAID" : "DROPPED"})
                          </span>
                        </p>
                        <p className="text-[#E8E6E1] mt-1">
                          {o.items.map((i) => `${i.quantity}x ${i.title}`).join(", ")}
                        </p>
                        <p className="text-[#857F76] mt-0.5">{formatTime(o.createdAtMs)}</p>
                      </div>
                      <span className="font-bold text-white shrink-0">{formatInr(o.total)}</span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Customer's Ayesha Chatbot Conversations */}
            <div className="rounded-xl bg-[#100E0D] border border-[#26231E] p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400 mb-3 flex items-center gap-1.5">
                <MessageSquare size={14} /> Conversations with Ayesha Chatbot
              </h4>
              {(() => {
                const localMatchedChats = overview.chats.filter(
                  (c) =>
                    (selectedProfile.email && c.userEmail === selectedProfile.email) ||
                    (selectedProfile.uid && c.userId === selectedProfile.uid)
                );
                const combinedChats =
                  userDetail && userDetail.chats.length > 0 ? userDetail.chats : localMatchedChats;

                if (combinedChats.length === 0) {
                  return <p className="text-xs text-[#857F76]">No Ayesha chatbot history recorded for this profile.</p>;
                }

                return (
                  <div className="space-y-5">
                    {combinedChats.map((ch, idx) => (
                      <div key={String(ch.sessionId || idx)} className="rounded-xl border border-[#24201B] bg-[#161412] p-4 space-y-2.5">
                        <div className="flex justify-between text-[11px] text-[#9E978D] border-b border-[#24201B] pb-2">
                          <span className="font-mono text-[#D4AF7A]">Session: {String(ch.sessionId || idx)}</span>
                          <span>{String(ch.updatedAtIST || formatTime(ch.updatedAt))}</span>
                        </div>
                        <div className="space-y-2 max-h-72 overflow-y-auto">
                          {(ch.messages || []).map((m, mi) => (
                            <div
                              key={mi}
                              className={`rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                                m.role === "user"
                                  ? "bg-[#9A7953]/25 border border-[#9A7953]/40 text-white ml-6"
                                  : "bg-[#221F1A] text-[#EAE6DF] mr-6"
                              }`}
                            >
                              <strong className="block text-[10px] uppercase tracking-wider text-[#9A7953] mb-0.5">
                                {m.role === "user" ? "Customer" : "Ayesha"}
                              </strong>
                              {m.content}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
