"use client";

import { useState, FormEvent } from "react";
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Gift,
  Sparkles,
  Building2,
  Mail,
  PackageCheck,
} from "lucide-react";
import { apiUrl } from "@/lib/api";

const PURPOSES = [
  "Corporate Gifting & Employee Rewards",
  "Wedding & Mehendi Favors",
  "Retail Shop / Wholesale Stocking",
  "Festive / Diwali / Client Appreciation",
  "Hotel / Hospitality Amenities",
  "Private Event / Other",
] as const;

const QUANTITY_TIERS = [
  { label: "10 - 24 Bottles", defaultCount: 15 },
  { label: "25 - 49 Bottles", defaultCount: 30 },
  { label: "50 - 99 Bottles", defaultCount: 60 },
  { label: "100 - 249 Bottles", defaultCount: 120 },
  { label: "250+ Bottles", defaultCount: 250 },
] as const;

const BUDGET_OPTIONS = [
  "Under ₹1,500 / bottle",
  "₹1,500 - ₹3,000 / bottle",
  "₹3,000 - ₹6,000 / bottle",
  "₹6,000+ Luxury / Niche",
  "Mix / Custom Total Budget",
] as const;

const FORMAT_OPTIONS = [
  "Full 50ml - 100ml Retail Boxes",
  "Discovery Sets & Miniatures",
  "Mix of Full Bottles & Gift Sets",
] as const;

function computeUnlockedPerks(qty: number) {
  if (qty >= 100) {
    return {
      tierName: "Enterprise / Wholesale Tier (100+ Bottles)",
      discount: "Up to 35% Extra Wholesale Discount",
      freebies:
        "Complimentary Tester Sample Box + Extra Bonus Full/Miniature Bottles + Custom Gift Cards + Split Multi-Pin Dispatch + ITC GST Invoice",
    };
  }
  if (qty >= 25) {
    return {
      tierName: "Corporate & Wedding Tier (25 - 99 Bottles)",
      discount: "20% - 28% Extra Bulk Discount",
      freebies:
        "2 Bonus Fragrance Miniatures per 25 bottles + Free Naseem Aqua 10ml Decant per bottle + Complimentary Gift Ribbon/Sleeves + GST Invoice",
    };
  }
  return {
    tierName: "Starter Event Tier (10 - 24 Bottles)",
    discount: "12% - 18% Extra Bulk Discount",
    freebies:
      "1 Complimentary Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men & Women with every order + Free Insured Pan-India Dispatch + GST Tax Invoice",
  };
}

interface SubmittedBulkState {
  quoteId: string;
  name: string;
  email: string;
  exactQuantity: number;
  unlockedPerks: string;
  bulkEmail: string;
  confirmationEmailSent: boolean;
}

export default function BulkOrderFormClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [gstin, setGstin] = useState("");
  const [purpose, setPurpose] = useState<string>(PURPOSES[0]);
  const [quantityTier, setQuantityTier] = useState<string>(QUANTITY_TIERS[1].label);
  const [exactQuantity, setExactQuantity] = useState<number>(30);
  const [budgetPerUnit, setBudgetPerUnit] = useState<string>(BUDGET_OPTIONS[1]);
  const [bottleFormat, setBottleFormat] = useState<string>(FORMAT_OPTIONS[0]);
  const [preferredBrands, setPreferredBrands] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [cityStatePincode, setCityStatePincode] = useState("");
  const [multiAddressDispatch, setMultiAddressDispatch] = useState(false);
  const [giftCustomization, setGiftCustomization] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedBulkState | null>(null);

  const livePerks = computeUnlockedPerks(Number.isFinite(exactQuantity) ? exactQuantity : 10);

  function handleTierChange(nextTier: string) {
    setQuantityTier(nextTier);
    const match = QUANTITY_TIERS.find((t) => t.label === nextTier);
    if (match) setExactQuantity(match.defaultCount);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch(apiUrl("/api/bulk-order"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          company,
          gstin,
          purpose,
          quantityTier,
          exactQuantity,
          budgetPerUnit,
          bottleFormat,
          preferredBrands,
          deliveryDate,
          cityStatePincode,
          multiAddressDispatch,
          giftCustomization,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setErrorMsg(
          data?.error ||
            "Could not submit your bulk request right now. Please email bulkorders@buyoctopusperfume.in."
        );
        return;
      }

      setSubmitted({
        quoteId: data.quoteId,
        name: name.trim(),
        email: email.trim(),
        exactQuantity,
        unlockedPerks: data.unlockedPerks || livePerks.discount,
        bulkEmail: data.bulkEmail || "bulkorders@buyoctopusperfume.in",
        confirmationEmailSent: Boolean(data.confirmationEmailSent),
      });
    } catch {
      setErrorMsg(
        "Network error while sending your bulk request. Please try again or email bulkorders@buyoctopusperfume.in."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-[18px] border border-emerald-200 bg-white p-6 sm:p-10 shadow-sm">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={30} />
          </div>
          <span className="inline-block rounded-full bg-[#141210] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4AF7A] mb-3">
            Quote Ref: #{submitted.quoteId}
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141210] mb-2">
            Bulk Order Request Received
          </h2>
          <p className="text-sm sm:text-base text-[#5C5954] leading-relaxed mb-6">
            Thank you, <strong className="text-[#141210]">{submitted.name}</strong>. Your requirement for{" "}
            <strong className="text-[#141210]">{submitted.exactQuantity} units</strong> has been forwarded immediately to our wholesale desk &amp; founder, and{" "}
            {submitted.confirmationEmailSent
              ? `a confirmation email has been dispatched to ${submitted.email}.`
              : `recorded for fast callback on your email (${submitted.email}) and WhatsApp.`}
          </p>

          <div className="rounded-[14px] border border-[#E5D3B3] bg-[#FAF7F0] p-5 text-left mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#9A7953] mb-1.5 flex items-center gap-1.5">
              <Mail size={14} /> Dedicated Bulk &amp; Corporate Desk Email
            </p>
            <p className="text-sm text-[#4A4742] mb-2">
              Want to share an SKU sheet, GST details, brand logo artwork, or custom delivery list? Reach us directly anytime at:
            </p>
            <a
              href={`mailto:${submitted.bulkEmail}?subject=Bulk%20Order%20${encodeURIComponent(submitted.quoteId)}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#141210] px-4 py-2.5 text-sm font-bold text-[#D4AF7A] hover:bg-[#2a2622] transition-colors"
            >
              <Mail size={15} />
              <span>{submitted.bulkEmail}</span>
            </a>
          </div>

          <div className="rounded-[12px] border border-[#E8E6E1] bg-[#FAF9F6] p-4 text-left text-xs text-[#5C5954] mb-6">
            <strong className="text-[#141210] block mb-1">Unlocked Tier Deals &amp; Freebies:</strong>
            {submitted.unlockedPerks}
          </div>

          <button
            type="button"
            onClick={() => setSubmitted(null)}
            className="inline-flex items-center justify-center rounded-lg border border-[#141210] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#141210] hover:bg-[#141210] hover:text-white transition-colors cursor-pointer"
          >
            Submit Another Bulk Requirement
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="bulk-quote-form" className="rounded-[18px] border border-[#E8E6E1] bg-white p-6 sm:p-9 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E8E6E1] pb-5 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7953] mb-1.5">
            <Sparkles size={13} /> Wholesale, Corporate &amp; Wedding Gifting Desk
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#141210]">
            Request Your Custom Bulk Quote &amp; Freebies
          </h2>
        </div>
        <div className="text-xs text-[#5C5954]">
          Direct Bulk Desk:{" "}
          <a
            href="mailto:bulkorders@buyoctopusperfume.in"
            className="font-bold text-[#9A7953] underline hover:text-[#141210]"
          >
            bulkorders@buyoctopusperfume.in
          </a>
        </div>
      </div>

      {/* Live Unlocked Tier Banner */}
      <div className="rounded-[12px] border border-[#E5D3B3] bg-[#FAF7F0] p-4 sm:p-5 mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7953] flex items-center gap-1.5">
            <Gift size={14} /> {livePerks.tierName}
          </p>
          <p className="text-sm sm:text-base font-bold text-[#141210]">{livePerks.discount}</p>
          <p className="text-xs text-[#5C5954] leading-relaxed">{livePerks.freebies}</p>
        </div>
        <div className="shrink-0 rounded-lg bg-[#141210] px-3.5 py-2 text-center">
          <span className="block text-[10px] uppercase tracking-widest text-[#B5B0A8]">Qty Selected</span>
          <span className="text-lg font-bold text-[#D4AF7A] tabular-nums">{exactQuantity} Units</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Section 1: Contact & Organisation Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="bulk-name" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              Full Name *
            </label>
            <input
              id="bulk-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bulk-email" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              Email Address *
            </label>
            <input
              id="bulk-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bulk-phone" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              Phone / WhatsApp *
            </label>
            <input
              id="bulk-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="bulk-company" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              Company / Event / Store Name
            </label>
            <div className="relative">
              <input
                id="bulk-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company, Wedding Family or Retail Shop"
                className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bulk-gstin" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              GSTIN (Optional - B2B Tax Invoice)
            </label>
            <input
              id="bulk-gstin"
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              placeholder="e.g. 08AABCU9603R1ZM"
              className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm uppercase text-[#222222] placeholder:text-[#999999] placeholder:normal-case focus:border-[#9A7953] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bulk-purpose" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              Order Purpose *
            </label>
            <select
              id="bulk-purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] focus:border-[#9A7953] focus:bg-white focus:outline-none"
            >
              {PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Section 2: Quantity, Format, Budget */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="bulk-tier" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              Quantity Slab *
            </label>
            <select
              id="bulk-tier"
              value={quantityTier}
              onChange={(e) => handleTierChange(e.target.value)}
              className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] focus:border-[#9A7953] focus:bg-white focus:outline-none"
            >
              {QUANTITY_TIERS.map((t) => (
                <option key={t.label} value={t.label}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bulk-exact-qty" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              Exact Units (Min 10) *
            </label>
            <input
              id="bulk-exact-qty"
              type="number"
              min={10}
              max={50000}
              required
              value={exactQuantity}
              onChange={(e) => setExactQuantity(Math.max(10, Number(e.target.value) || 10))}
              className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm font-semibold text-[#222222] focus:border-[#9A7953] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bulk-format" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              Bottle / Pack Format *
            </label>
            <select
              id="bulk-format"
              value={bottleFormat}
              onChange={(e) => setBottleFormat(e.target.value)}
              className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] focus:border-[#9A7953] focus:bg-white focus:outline-none"
            >
              {FORMAT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bulk-budget" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              Target Price Range *
            </label>
            <select
              id="bulk-budget"
              value={budgetPerUnit}
              onChange={(e) => setBudgetPerUnit(e.target.value)}
              className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] focus:border-[#9A7953] focus:bg-white focus:outline-none"
            >
              {BUDGET_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Section 3: Fragrance Preferences & Logistics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label htmlFor="bulk-brands" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
              Preferred Brands, Perfumes or Assortment Ratio *
            </label>
            <input
              id="bulk-brands"
              type="text"
              required
              value={preferredBrands}
              onChange={(e) => setPreferredBrands(e.target.value)}
              placeholder="e.g. 20x Rasasi Hawas Ice, 15x Lattafa Khamrah, 15x Designer Women..."
              className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bulk-location" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
                Delivery City, State &amp; Pincode *
              </label>
              <input
                id="bulk-location"
                type="text"
                required
                value={cityStatePincode}
                onChange={(e) => setCityStatePincode(e.target.value)}
                placeholder="e.g. Bengaluru, KA - 560001"
                className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="bulk-date" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
                Target Delivery Date (Optional)
              </label>
              <input
                id="bulk-date"
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] focus:border-[#9A7953] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="bulk-notes" className="block text-xs font-semibold uppercase tracking-wider text-[#4A4742] mb-1.5">
            Gift Wrapping, Custom Message Cards, Freebies or Additional Requirements
          </label>
          <textarea
            id="bulk-notes"
            rows={4}
            value={giftCustomization}
            onChange={(e) => setGiftCustomization(e.target.value)}
            placeholder="Share gift wrapping preferences, men/women ratio, complimentary tester requests, sample needs, or multi-city courier requirements..."
            className="w-full rounded-xl border border-[#dcdcdc] bg-[#fafafa] px-4 py-3 text-sm text-[#222222] placeholder:text-[#999999] focus:border-[#9A7953] focus:bg-white focus:outline-none"
          />
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-4 py-3.5 text-sm text-[#4A4742] cursor-pointer">
          <input
            type="checkbox"
            checked={multiAddressDispatch}
            onChange={(e) => setMultiAddressDispatch(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[#9A7953] rounded cursor-pointer"
          />
          <span>
            <strong className="text-[#141210]">Split / Multi-Address Dispatch Needed:</strong> Ship gift boxes directly to multiple employee, client, or wedding guest pin codes across India.
          </span>
        </label>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-2 text-xs text-[#6E6A63]">
            <Building2 size={15} className="text-[#9A7953] shrink-0" />
            <span>Custom tiered quote + freebie breakdown emailed within 4 - 12 hours via <strong>bulkorders@buyoctopusperfume.in</strong>.</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#141210] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#9A7953] transition-colors disabled:opacity-60 cursor-pointer shrink-0"
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Submitting Bulk Request...</span>
              </>
            ) : (
              <>
                <Send size={15} />
                <span>Submit Bulk Inquiry</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#F0EEE9] text-xs text-[#5C5954]">
          <div className="flex items-center gap-2">
            <PackageCheck size={15} className="text-[#9A7953] shrink-0" />
            <span>100% Factory-Sealed &amp; Batch Coded</span>
          </div>
          <div className="flex items-center gap-2">
            <Gift size={15} className="text-[#9A7953] shrink-0" />
            <span>Free 7ML Testers &amp; Bonus Bottles</span>
          </div>
          <div className="flex items-center gap-2">
            <Building2 size={15} className="text-[#9A7953] shrink-0" />
            <span>Full B2B GST Input Credit Invoice</span>
          </div>
        </div>
      </form>
    </div>
  );
}
