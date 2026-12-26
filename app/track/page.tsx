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
    if (phase === "processing") return "bg-[#FBF6EE]/30 border-[#D4AF7A] text-[#D4AF7A]";
    if (phase === "shipped") return "bg-[#347A54]/30 border-[#347A54] text-[#A6E3BE]";
    if (phase === "failed") return "bg-[#B83232]/20 border-[#B83232] text-[#FCA5A5]";
    return "bg-[#347A54]/30 border-[#347A54] text-[#A6E3BE]";
  };

  const getStatusIcon = (phase: string) => {
    if (phase === "processing") return <Clock size={12} />;
    if (phase === "shipped") return <Truck size={12} />;
    if (phase === "failed") return <XCircle size={12} />;
    return <CheckCircle2 size={12} />;
  };

  return (
    <div className="bg-[#FAF9F6] min-h-screen py-10 sm:py-16">
      <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
        
        {/* Header Breadcrumb & Title */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#141210] text-[#D4AF7A] text-[11px] font-bold uppercase tracking-[0.18em] mb-4 shadow-xs">
            <Truck size={13} />
            <span>Pan-India Live Dispatch Tracking</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-semibold text-[#141210] tracking-tight">
            Track Your Shipment
          </h1>
          <p className="text-sm sm:text-base text-[#5C5954] mt-3 max-w-xl mx-auto leading-relaxed">
            Enter your Octopus Order Reference ID (e.g. <strong className="text-[#141210]">ORD-1793902511615</strong>) to view real-time transit status and estimated delivery.
          </p>
        </div>

        {/* Search Input Card */}
        <div className="bg-white border border-[#E8E6E1] rounded-[16px] p-5 sm:p-7 shadow-sm mb-8 overflow-hidden relative">
          {loading && (
            <div className="fc-progress-track absolute top-0 left-0 right-0 rounded-none">
              <div className="fc-progress-bar" />
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9A7953]"
              />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Enter Order ID (ORD-XXXXX)..."
                className="w-full pl-11 pr-4 py-3.5 rounded-[8px] border border-[#D4CFC7] bg-[#FAF9F6] focus:bg-white focus:border-[#9A7953] focus:outline-none text-sm text-[#141210] placeholder-[#888888] font-medium transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-luxury-primary px-8 py-3.5 text-xs tracking-[0.16em] uppercase flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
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
          <div className="bg-[#FFF5F5] border border-[#FCD8D8] rounded-[12px] p-5 mb-8 flex items-start gap-3.5 text-[#B83232]">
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
                ? "bg-[#1A1210] border-b-4 border-[#B83232]" 
                : "bg-[#141210] border-b-4 border-[#9A7953]"
            }`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D4AF7A]">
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
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B8B2A8] block">
                      Estimated Delivery Date (EDD)
                    </span>
                    <span className="font-serif text-xl sm:text-2xl font-bold text-[#D4AF7A]">
                      {order.edd}
                    </span>
                    <span className="text-[11px] text-[#A0988C] block mt-0.5">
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
                      <span className="text-[#888888] block text-[10px] uppercase tracking-wider">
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
                    <Clock size={18} className="text-[#D4AF7A] shrink-0 mt-0.5" />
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
                  <div className="flex items-start gap-3 p-4 rounded-[8px] bg-[#B83232]/10 border border-[#B83232]/30">
                    <AlertTriangle size={18} className="text-[#FCA5A5] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#FCA5A5]">Delivery Attempt Failed</p>
                      <p className="text-xs text-[#D4A0A0] mt-1 leading-relaxed">
                        {order.statusDetail}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 rounded-[8px] bg-white/5 border border-white/10">
                    <RotateCcw size={18} className="text-[#D4AF7A] shrink-0 mt-0.5" />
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
            <div className="bg-white border border-[#E8E6E1] rounded-[16px] p-6 sm:p-8 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#9A7953] mb-6">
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
                            ? "bg-[#B83232] text-white border-2 border-[#B83232]"
                            : isCompleted
                            ? "bg-[#141210] text-[#D4AF7A] border-2 border-[#9A7953]"
                            : "bg-[#F7F6F3] text-[#888888] border border-[#D4CFC7]"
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
                              ? "text-[#B83232]"
                              : isCompleted
                              ? "text-[#141210]"
                              : "text-[#777777]"
                          }`}
                        >
                          {step.title}
                        </p>
                        <p className="text-xs text-[#5C5954] mt-1 leading-snug">
                          {step.desc}
                        </p>
                        {isCurrent && (
                          <span className={`inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            isFailed
                              ? "bg-[#FFF5F5] text-[#B83232] border border-[#FCD8D8]"
                              : "bg-[#F5EFE6] text-[#9A7953] border border-[#D4AF7A]/30"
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
            <div className="bg-white border border-[#E8E6E1] rounded-[16px] p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E8E6E1]">
                <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#9A7953]">
                  Package Contents ({order.items.length} items)
                </h3>
                <span className="text-xs text-[#777777] font-medium">
                  Total Value: <strong className="text-[#141210]">₹{order.total.toLocaleString("en-IN")}</strong>
                </span>
              </div>

              <div className="space-y-3">
                {order.items.map((item, idx) => (
                  <div
                    key={`${order.orderId}-item-${idx}`}
                    className="flex items-center gap-3.5 p-3 rounded-[8px] bg-[#FAF9F6] border border-[#E8E6E1]"
                  >
                    <div className="relative w-14 h-14 bg-white border border-[#E8E6E1] rounded-[6px] shrink-0 p-1 overflow-hidden">
                      <ShimmerImage
                        src={item.image || "/placeholder.svg"}
                        alt={item.title}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#141210] line-clamp-1">
                        {item.price === 0 && item.title.toLowerCase().includes("paradox")
                          ? "FREE Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men & Women"
                          : item.title}
                      </p>
                      <div className="flex items-center justify-between text-xs text-[#5C5954] mt-1">
                        <span>Quantity: <strong>{item.quantity}</strong></span>
                        <span className="font-bold text-[#141210]">
                          {item.price === 0 ? "FREE" : `₹${item.price.toLocaleString("en-IN")}`}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Complimentary Gift Assurance */}
              <div className="mt-4 p-3.5 rounded-[8px] bg-[#FAF7F2] border border-[#D4AF7A]/30 flex items-center gap-3">
                <Gift size={18} className="text-[#9A7953] shrink-0" />
                <p className="text-xs text-[#3E3C38] leading-relaxed">
                  <strong>Complimentary Gift Included:</strong> Every package is packed with a Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men &amp; Women and sealed in tamper-evident honeycomb protection.
                </p>
              </div>
            </div>

            {/* Help & Support Strip */}
            <div className="rounded-[12px] bg-[#FAF9F6] border border-[#E8E6E1] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white border border-[#E8E6E1] flex items-center justify-center text-[#9A7953] shrink-0">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#141210]">
                    Need Assistance With Your Order?
                  </p>
                  <p className="text-xs text-[#5C5954] mt-0.5">
                    Our direct concierge desk is on standby:{" "}
                    <a href="mailto:support@buyoctopusperfume.in" className="font-semibold text-[#9A7953] underline">
                      support@buyoctopusperfume.in
                    </a>
                  </p>
                </div>
              </div>

              <Link
                href="/account?tab=orders"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[6px] border border-[#141210] text-[#141210] hover:bg-[#141210] hover:text-white text-xs font-bold uppercase tracking-wider transition-colors shrink-0"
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
        <div className="bg-[#FAF9F6] min-h-screen py-10 sm:py-16">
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
