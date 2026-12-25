"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { apiUrl } from "@/lib/api";
import {
  Clock,
  ShieldAlert,
  Video,
  Scale,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  PackageX,
  ChevronDown,
} from "lucide-react";

const TOPICS = [
  "Order Status & Sourcing Timeline",
  "Damaged / Faulty Item Exchange",
  "Product Authenticity & Fragrance Inquiry",
  "Corporate / Bulk Gifting",
  "Other General Inquiry",
] as const;

interface SubmittedState {
  ticketId: string;
  name: string;
  email: string;
}

export default function ContactFormClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [orderId, setOrderId] = useState("");
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [acknowledgedPolicy, setAcknowledgedPolicy] = useState(false);

  const [briefingOpen, setBriefingOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedState | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!acknowledgedPolicy) {
      setErrorMsg(
        "Please confirm you have read our sourcing timeline, no-refunds, and dispute policies before sending your message."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(apiUrl("/api/contact"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          orderId,
          topic,
          message,
          acknowledgedPolicy,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setErrorMsg(
          data?.error ||
            "Could not submit your inquiry right now. Please try again."
        );
        return;
      }

      setSubmitted({
        ticketId: data.ticketId,
        name: name.trim(),
        email: email.trim(),
      });
      setName("");
      setEmail("");
      setPhone("");
      setOrderId("");
      setTopic(TOPICS[0]);
      setMessage("");
      setAcknowledgedPolicy(false);
    } catch {
      setErrorMsg(
        "Network error while submitting your message. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="not-prose my-10 space-y-6">
      {/* Interactive Contact Form */}
      <div className="rounded-[16px] border border-[#ebebeb] bg-white p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h2 className="font-sans text-xl sm:text-2xl font-bold text-[#222222] mb-1.5">
            Send a Direct Message to Customer Care
          </h2>
          <p className="text-sm text-[#6a6a6a] mb-0">
            Your message is logged immediately in our order desk and forwarded directly to our founder &amp; support team for fast resolution.
          </p>
        </div>

        {submitted ? (
          <div className="rounded-[14px] border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 size={26} />
            </div>
            <h3 className="font-sans text-lg font-bold text-[#222222] mb-1">
              Inquiry Received — Ticket {submitted.ticketId}
            </h3>
            <p className="text-sm text-[#4a4a4a] max-w-lg mx-auto mb-4">
              Thank you, <strong className="text-[#222222]">{submitted.name}</strong>. Your message has been saved to our priority support desk and dispatched to our team immediately. We will respond to{" "}
              <strong className="text-[#222222]">{submitted.email}</strong> within 24 hours.
            </p>
            <button
              type="button"
              onClick={() => setSubmitted(null)}
              className="inline-flex items-center justify-center rounded-lg bg-[#222222] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3a3a3a] transition-colors"
            >
              Send Another Inquiry
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMsg && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#4a4a4a] mb-1.5"
                >
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#4a4a4a] mb-1.5"
                >
                  Email Address *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="contact-phone"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#4a4a4a] mb-1.5"
                >
                  Phone / WhatsApp Number *
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-order-id"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#4a4a4a] mb-1.5"
                >
                  Order ID (if applicable)
                </label>
                <input
                  id="contact-order-id"
                  type="text"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder="e.g. ORD-1796XXXXXX"
                  className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-topic"
                className="block text-xs font-semibold uppercase tracking-wider text-[#4a4a4a] mb-1.5"
              >
                Inquiry Topic *
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] focus:border-[#9A7953] focus:bg-white focus:outline-none transition-colors"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs font-semibold uppercase tracking-wider text-[#4a4a4a] mb-1.5"
              >
                Message *
              </label>
              <textarea
                id="contact-message"
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your question, order details, or unboxing video link (if reporting a damaged or faulty bottle)..."
                className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none transition-colors resize-y"
              />
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-[#e5dfd4] bg-[#faf8f4] p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={acknowledgedPolicy}
                onChange={(e) => setAcknowledgedPolicy(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-[#bfa88a] accent-[#9A7953]"
              />
              <span className="text-xs text-[#444444] leading-relaxed">
                I confirm that I have read and agreed to the store policies — including the up-to-90-day sourced delivery timeline, strictly no-refunds / damaged-or-faulty-exchange-only policy, and that payment gateway or bank disputes are not permitted unless a faulty product is physically received.
              </span>
            </label>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
              <p className="text-xs text-[#777777] mb-0">
                Or track your live order status on the{" "}
                <Link href="/track" className="text-[#9A7953] font-semibold underline">
                  Track Order page
                </Link>
                .
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#222222] px-7 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#9A7953] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Send size={16} /> Submit Inquiry
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Creative Pre-Contact Store Policy Briefing (Below Form, Folded by Default) */}
      <div className="rounded-[16px] border border-[#e5dfd4] bg-gradient-to-br from-[#faf8f4] via-[#f7f7f7] to-[#f4efe6] shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setBriefingOpen((prev) => !prev)}
          aria-expanded={briefingOpen}
          className="w-full px-6 py-5 sm:px-8 sm:py-6 flex items-center justify-between gap-4 text-left hover:bg-black/[0.02] transition-colors cursor-pointer"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7953]">
              <ShieldAlert size={14} /> Quick Briefing Before Reaching Customer Care
            </span>
            <h2 className="font-sans text-lg sm:text-xl font-bold text-[#222222] mt-1 mb-0">
              4 Things to Know Before You Message Us
            </h2>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline-block text-xs font-medium text-[#6a6a6a] bg-white px-3 py-1.5 rounded-full border border-[#e5dfd4]">
              {briefingOpen ? "Hide details" : "Tap to view"}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white border border-[#e5dfd4] text-[#9A7953]">
              <ChevronDown
                size={18}
                className={`transition-transform duration-200 ${briefingOpen ? "rotate-180" : ""}`}
              />
            </span>
          </div>
        </button>

        {briefingOpen && (
          <div className="px-6 pb-6 sm:px-8 sm:pb-8 pt-2 border-t border-[#e5dfd4]">
            <p className="text-sm text-[#4a4a4a] leading-relaxed mt-3 mb-5">
              Most questions are resolved instantly once you review how our catalogue is sourced and protected. By placing any order on{" "}
              <strong className="text-[#222222]">buyoctopusperfume.in</strong>, every customer agrees to these binding terms:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/90 rounded-[12px] border border-[#ebebeb] p-4 flex gap-3.5">
                <div className="h-9 w-9 shrink-0 rounded-lg bg-[#f5efe6] text-[#9A7953] flex items-center justify-center">
                  <Clock size={18} />
                </div>
                <div>
                  <h3 className="font-sans text-sm font-bold text-[#222222] mb-1">
                    1. Sourced Fragrances: Up to 90 Days
                  </h3>
                  <p className="text-xs text-[#555555] leading-relaxed mb-0">
                    We are curators and resellers, not manufacturers. Imported bottles &amp; Middle Eastern retail pulls may take{" "}
                    <strong className="text-[#222222]">up to 90 days</strong> for sourcing, customs clearance, and India dispatch.{" "}
                    <Link href="/pages/shipping-policy" className="text-[#9A7953] font-semibold underline">
                      Shipping Policy
                    </Link>
                  </p>
                </div>
              </div>

              <div className="bg-white/90 rounded-[12px] border border-[#ebebeb] p-4 flex gap-3.5">
                <div className="h-9 w-9 shrink-0 rounded-lg bg-[#f5efe6] text-[#9A7953] flex items-center justify-center">
                  <PackageX size={18} />
                </div>
                <div>
                  <h3 className="font-sans text-sm font-bold text-[#222222] mb-1">
                    2. Strictly No Refunds or General Returns
                  </h3>
                  <p className="text-xs text-[#555555] leading-relaxed mb-0">
                    Once sourced or dispatched, monetary refunds and preference returns are not offered. We{" "}
                    <strong className="text-[#222222]">only exchange damaged or factory-faulty products</strong>.{" "}
                    <Link href="/pages/returns-refund-policy" className="text-[#9A7953] font-semibold underline">
                      Exchange Policy
                    </Link>
                  </p>
                </div>
              </div>

              <div className="bg-white/90 rounded-[12px] border border-[#ebebeb] p-4 flex gap-3.5">
                <div className="h-9 w-9 shrink-0 rounded-lg bg-[#f5efe6] text-[#9A7953] flex items-center justify-center">
                  <Video size={18} />
                </div>
                <div>
                  <h3 className="font-sans text-sm font-bold text-[#222222] mb-1">
                    3. Mandatory 360° Unboxing Video
                  </h3>
                  <p className="text-xs text-[#555555] leading-relaxed mb-0">
                    Reporting transit damage or a faulty spray? Keep a continuous, unedited{" "}
                    <strong className="text-[#222222]">360° unboxing video</strong> (starting from the sealed shipping label) and raise it within 7 days of delivery.
                  </p>
                </div>
              </div>

              <div className="bg-white/90 rounded-[12px] border border-[#ebebeb] p-4 flex gap-3.5">
                <div className="h-9 w-9 shrink-0 rounded-lg bg-[#f5efe6] text-[#9A7953] flex items-center justify-center">
                  <Scale size={18} />
                </div>
                <div>
                  <h3 className="font-sans text-sm font-bold text-[#222222] mb-1">
                    4. No Payment Gateway / Bank Disputes
                  </h3>
                  <p className="text-xs text-[#555555] leading-relaxed mb-0">
                    Chargebacks or bank/UPI disputes on Razorpay or PayU are{" "}
                    <strong className="text-[#222222]">not acceptable</strong> unless you physically receive a faulty item and follow our exchange process.{" "}
                    <Link href="/pages/terms-conditions" className="text-[#9A7953] font-semibold underline">
                      Terms &amp; Conditions
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
