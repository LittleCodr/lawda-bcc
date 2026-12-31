"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { apiUrl } from "@/lib/api";
import {
  Truck,
  Package,
  Search,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
  ArrowRight,
  Gift,
  Mail,
  Loader2,
  XCircle,
  RotateCcw,
  PackageX,
  Warehouse,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";
import { TrackSkeleton } from "@/components/Skeleton";
import ShimmerImage from "@/components/ShimmerImage";

interface TrackedOrder {
  orderId: string;
  customerName: string;
  mobile: string;
  city: string;
  state: string;
  pincode: string;
  items: Array<{ title: string; quantity: number; price: number; image?: string }>;
  total: number;
  paymentMethod: string;
  createdAt: string;
  courier: string;
  awb: string;
  status: string;
  statusDetail: string;
  stepIndex?: number;
  phase: "processing" | "shipped" | "failed";
  edd: string;
  trackingUrl?: string;
  refundNote?: string;
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialQuery =
    searchParams.get("orderId") || searchParams.get("awb") || searchParams.get("q") || "";

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchTracking = async (searchVal: string) => {
    if (!searchVal.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl(`/api/track?q=${encodeURIComponent(searchVal.trim())}`));
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Shipment not found. Please verify your reference number.");
        setOrder(null);
      } else {
        setOrder(data.order);
        setError(null);
      }
    } catch {
      setError("Unable to connect to courier gateway. Please try again or email support@buyoctopusperfume.in.");
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialQuery) return;
    const raf = requestAnimationFrame(() => {
      fetchTracking(initialQuery);
    });
    return () => cancelAnimationFrame(raf);
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryInput.trim()) {
      toast.error("Please enter your Order ID");
      return;
    }
    router.push(`/track?orderId=${encodeURIComponent(queryInput.trim())}`);
    fetchTracking(queryInput.trim());
  };

  // 3-step progress flow
  const STEPS = [
    {
      title: "Processing at Warehouse",
      desc: "Order received and waiting to be packed with honeycomb protection",
      icon: Warehouse,
      phaseKey: "processing" as const,
    },
    {
      title: "Order Shipped",
      desc: "In transit with Maruti Couriers to your delivery address",
      icon: Truck,
      phaseKey: "shipped" as const,
    },
    {
      title: "Delivery Failed",
      desc: "Delivery agent could not reach customer — package returning to seller",
      icon: PackageX,
      phaseKey: "failed" as const,
    },
  ];

  const getPhaseIndex = (phase: string) => {
    if (phase === "processing") return 1;
    if (phase === "shipped") return 2;
    if (phase === "failed") return 3;
    return 1;
  };

  const getStatusBadgeStyle = (phase: string) => {
    if (phase === "processing") return "bg-[#FBF6EE]/30 border-brand-light text-brand-light";
    if (phase === "shipped") return "bg-[#347A54]/30 border-[#347A54] text-[#A6E3BE]";
    if (phase === "failed") return "bg-brand-ink/20 border-brand text-[#FCA5A5]";
    return "bg-[#347A54]/30 border-[#347A54] text-[#A6E3BE]";
  };

  const getStatusIcon = (phase: string) => {
    if (phase === "processing") return <Clock size={12} />;
    if (phase === "shipped") return <Truck size={12} />;
    if (phase === "failed") return <XCircle size={12} />;
    return <CheckCircle2 size={12} />;
  };

  return (
    <div className="bg-surface min-h-screen py-10 sm:py-16">
      <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
        
        {/* Header Breadcrumb & Title */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-night text-brand-light text-xs font-bold mb-4 shadow-xs">
            <Truck size={13} />
            <span>Pan-India Live Dispatch Tracking</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold text-ink tracking-tight">
            Track Your Shipment
          </h1>
          <p className="text-sm sm:text-base text-muted mt-3 max-w-xl mx-auto leading-relaxed">
            Enter your Octopus Order Reference ID (e.g. <strong className="text-ink">ORD-1700000000000</strong>) to view real-time transit status and estimated delivery.
          </p>
        </div>

        {/* Search Input Card */}
        <div className="bg-canvas border border-line rounded-[16px] p-5 sm:p-7 shadow-sm mb-8 overflow-hidden relative">
          {loading && (
            <div className="fc-progress-track absolute top-0 left-0 right-0 rounded-none">
              <div className="fc-progress-bar" />
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-ink"
              />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Enter Order ID (ORD-XXXXX)..."
                className="w-full pl-11 pr-4 py-3.5 rounded-[8px] border border-line-strong bg-surface focus:bg-canvas focus:border-brand focus:outline-none text-sm text-ink placeholder-[#888888] font-medium transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-luxury-primary px-8 py-3.5 text-xs flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Tracking...</span>
                </>
              ) : (
                <>
                  <Truck size={15} />
                  <span>Track Parcel</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="bg-brand-tint border border-[#FCD8D8] rounded-[12px] p-5 mb-8 flex items-start gap-3.5 text-brand-ink">
            <AlertCircle size={20} className="shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold mb-1">No Shipment Found</p>
              <p className="text-xs text-[#802020] leading-relaxed">{error}</p>
              <p className="text-xs text-[#802020] mt-2">
                Need help locating your parcel? Write to our concierge desk at{" "}
                <a href="mailto:support@buyoctopusperfume.in" className="font-semibold underline">
                  support@buyoctopusperfume.in
                </a>{" "}
                and we will verify within minutes.
              </p>
            </div>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && <TrackSkeleton />}

        {/* Live Tracking Result Card */}
        {!loading && order && (
          <div className="space-y-6">
            
            {/* Main Status Header */}
            <div className={`rounded-[16px] text-white p-6 sm:p-8 shadow-md ${
              order.phase === "failed" 
                ? "bg-[#1A1210] border-b-4 border-brand" 
                : "bg-night border-b-4 border-brand"
            }`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-2">
                    <span className="text-xs font-bold tracking-[0.2em] text-brand-light">
                      Shipment Status
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 ${getStatusBadgeStyle(order.phase)}`}>
                      {getStatusIcon(order.phase)}
                      {order.status}
                    </span>
                  </div>
                  <h2 className="font-mono text-xl sm:text-2xl font-bold tracking-tight text-white">
                    {order.orderId}
                  </h2>
                  <p className="text-xs text-[#B8B2A8] mt-1">
                    Booked for: <strong className="text-white">{order.customerName}</strong> ·{" "}
                    Destination: <strong className="text-white">{order.city}, {order.state} ({order.pincode})</strong>
                  </p>
                </div>

                {order.phase !== "failed" && (
                  <div className="md:text-right bg-white/5 md:bg-transparent p-4 md:p-0 rounded-lg border md:border-0 border-white/10">
                    <span className="text-xs font-bold text-[#B8B2A8] block">
                      Estimated Delivery Date (EDD)
                    </span>
                    <span className="font-display text-xl sm:text-2xl font-bold text-brand-light">
                      {order.edd}
                    </span>
                    <span className="text-xs text-[#A0988C] block mt-0.5">
                      Via Maruti Couriers
                    </span>
                  </div>
                )}
              </div>

              {/* Courier Info Strip — only for shipped phase */}
              {order.phase === "shipped" && (
                <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div>
                      <span className="text-muted block text-xs">
                        Logistics Partner
                      </span>
                      <strong className="text-white text-sm">{order.courier}</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Processing phase info */}
              {order.phase === "processing" && (
                <div className="pt-6">
                  <div className="flex items-start gap-3 p-4 rounded-[8px] bg-white/5 border border-white/10">
                    <Clock size={18} className="text-brand-light shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-white">Order Being Prepared</p>
                      <p className="text-xs text-[#B8B2A8] mt-1 leading-relaxed">
                        {order.statusDetail}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Failed phase alert */}
              {order.phase === "failed" && (
                <div className="pt-6 space-y-4">
                  <div className="flex items-start gap-3 p-4 rounded-[8px] bg-brand-ink/10 border border-brand/30">
                    <AlertTriangle size={18} className="text-[#FCA5A5] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#FCA5A5]">Delivery Attempt Failed</p>
                      <p className="text-xs text-[#D4A0A0] mt-1 leading-relaxed">
                        {order.statusDetail}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 rounded-[8px] bg-white/5 border border-white/10">
                    <RotateCcw size={18} className="text-brand-light shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-white">Refund Information</p>
                      <p className="text-xs text-[#B8B2A8] mt-1 leading-relaxed">
                        {order.refundNote}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 3-Step Interactive Shipment Stepper */}
            <div className="bg-canvas border border-line rounded-[16px] p-6 sm:p-8 shadow-sm">
              <h3 className="text-xs font-bold text-brand-ink mb-6">
                Shipment Progress
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 relative">
                {STEPS.map((step, idx) => {
                  const stepNum = idx + 1;
                  const activePhaseIdx = getPhaseIndex(order.phase);
                  const isCompleted = activePhaseIdx >= stepNum;
                  const isCurrent = activePhaseIdx === stepNum;
                  const isFailed = step.phaseKey === "failed" && isCompleted;
                  const Icon = step.icon;

                  return (
                    <div key={step.title} className="relative flex sm:flex-col items-start gap-3 sm:gap-2">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                          isFailed
                            ? "bg-brand-ink text-white border-2 border-brand"
                            : isCompleted
                            ? "bg-night text-brand-light border-2 border-brand"
                            : "bg-surface text-muted border border-line-strong"
                        }`}
                      >
                        {isFailed ? (
                          <XCircle size={16} />
                        ) : isCompleted ? (
                          <Check size={16} />
                        ) : (
                          <Icon size={16} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold leading-tight ${
                            isFailed
                              ? "text-brand-ink"
                              : isCompleted
                              ? "text-ink"
                              : "text-muted"
                          }`}
                        >
                          {step.title}
                        </p>
                        <p className="text-xs text-muted mt-1 leading-snug">
                          {step.desc}
                        </p>
                        {isCurrent && (
                          <span className={`inline-block mt-2 px-2 py-0.5 rounded text-xs font-bold ${
                            isFailed
                              ? "bg-brand-tint text-brand-ink border border-[#FCD8D8]"
                              : "bg-brand-tint text-brand-ink border border-brand-light/30"
                          }`}>
                            Current Stage
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Package Contents Card */}
            <div className="bg-canvas border border-line rounded-[16px] p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-line">
                <h3 className="text-xs font-bold text-brand-ink">
                  Package Contents ({order.items.length} items)
                </h3>
                <span className="text-xs text-muted font-medium">
                  Total Value: <strong className="text-ink">₹{order.total.toLocaleString("en-IN")}</strong>
                </span>
              </div>

              <div className="space-y-3">
                {order.items.map((item, idx) => (
                  <div
                    key={`${order.orderId}-item-${idx}`}
                    className="flex items-center gap-3.5 p-3 rounded-[8px] bg-surface border border-line"
                  >
                    <div className="relative w-14 h-14 bg-canvas border border-line rounded-[6px] shrink-0 p-1 overflow-hidden">
                      <ShimmerImage
                        src={item.image || "/placeholder.svg"}
                        alt={item.title}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-ink line-clamp-1">
                        {item.price === 0 && item.title.toLowerCase().includes("paradox")
                          ? "FREE Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men & Women"
                          : item.title}
                      </p>
                      <div className="flex items-center justify-between text-xs text-muted mt-1">
                        <span>Quantity: <strong>{item.quantity}</strong></span>
                        <span className="font-bold text-ink">
                          {item.price === 0 ? "FREE" : `₹${item.price.toLocaleString("en-IN")}`}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Complimentary Gift Assurance */}
              <div className="mt-4 p-3.5 rounded-[8px] bg-[#FAF7F2] border border-brand-light/30 flex items-center gap-3">
                <Gift size={18} className="text-brand-ink shrink-0" />
                <p className="text-xs text-body leading-relaxed">
                  <strong>Complimentary Gift Included:</strong> Every package is packed with a Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men &amp; Women and sealed in tamper-evident honeycomb protection.
                </p>
              </div>
            </div>

            {/* Help & Support Strip */}
            <div className="rounded-[12px] bg-surface border border-line p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-canvas border border-line flex items-center justify-center text-brand-ink shrink-0">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">
                    Need Assistance With Your Order?
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    Our direct concierge desk is on standby:{" "}
                    <a href="mailto:support@buyoctopusperfume.in" className="font-semibold text-brand-ink underline">
                      support@buyoctopusperfume.in
                    </a>
                  </p>
                </div>
              </div>

              <Link
                href="/account?tab=orders"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[6px] border border-ink text-ink hover:bg-night hover:text-white text-xs font-bold transition-colors shrink-0"
              >
                <span>View Full Order History</span>
                <ArrowRight size={13} />
              </Link>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-surface min-h-screen py-10 sm:py-16">
          <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
            <TrackSkeleton />
          </div>
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
