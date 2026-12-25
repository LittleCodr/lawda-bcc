import fs from "fs";
import path from "path";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Truck, RefreshCcw, Heart, Info, FileText, Lock, Box, Banknote, Calendar, CheckCircle2, Mail } from "lucide-react";
import ContactFormClient from "@/components/ContactFormClient";
import OpenLiveChatButton from "@/components/OpenLiveChatButton";

// Pure Static Site Generation (SSG)
export const dynamicParams = false;
export const revalidate = false;

export function generateStaticParams() {
  return [
    { slug: "about-us" },
    { slug: "contact" },
    { slug: "shipping-policy" },
    { slug: "returns-refund-policy" },
    { slug: "privacy-policy" },
    { slug: "terms-conditions" },
  ];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const ALIAS_MAP: Record<string, string> = {
    "refund-policy": "returns-refund-policy",
    "terms-of-service": "terms-conditions",
    "contact-information": "contact",
  };
  const slug = ALIAS_MAP[rawSlug] || rawSlug;
  const META_TITLES: Record<string, { title: string; description: string }> = {
    "about-us": {
      title: "About Octopus Perfumes India (2026) | Authentic Fragrances, Certificates & Verification",
      description:
        "Learn about Octopus Perfumes India (buyoctopusperfume.in) — 16,400+ genuine perfumes across 431 houses (73 Middle Eastern brands), verified AJIO Luxe & Sharaya Cosmocare certificates, and batch verification.",
    },
    contact: {
      title: "Contact Octopus Perfumes Support | India Fragrance Concierge",
      description:
        "Reach Octopus Perfumes India customer care at support@buyoctopusperfume.in or hello@buyoctopusperfume.in for order tracking, batch verification, prepaid delivery questions, and return requests.",
    },
    "shipping-policy": {
      title: "Shipping & Sourcing Policy (Up to 90 Days for Sourced Imports) | Octopus Perfumes",
      description:
        "Shipping policy for buyoctopusperfume.in (Last Updated: 29 November 2026). Ready stock ships in 2–5 business days across India; sourced imported & Middle Eastern items may take up to 90 days.",
    },
    "returns-refund-policy": {
      title: "Refund & Exchange Policy (No Refunds · Damaged/Faulty Exchange Only) | Octopus Perfumes",
      description:
        "Policy updated 29 November 2026: Refunds and general returns are not applicable on buyoctopusperfume.in. Only verified transit-damaged or faulty items qualify for exchange.",
    },
    "privacy-policy": {
      title: "Privacy Policy | Octopus Perfumes India",
      description:
        "Privacy Policy for Octopus Perfumes India (Last Updated: 29 November 2026). How we collect, secure, and protect customer order and Razorpay payment data.",
    },
    "terms-conditions": {
      title: "Terms & Conditions | Octopus Perfumes India",
      description:
        "Terms & Conditions governing independent sourcing timelines (up to 90 days on sourced imports), non-refundable orders, and damaged-item exchanges at buyoctopusperfume.in (Last Updated: 29 November 2026).",
    },
  };
  const entry = META_TITLES[slug];
  if (!entry) {
    return {
      title: "Page Not Found | Octopus Perfumes",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: entry.title,
    description: entry.description,
    alternates: {
      canonical: `https://buyoctopusperfume.in/pages/${slug}`,
    },
  };
}

const SIDEBAR_LINKS = [
  { slug: "about-us", title: "About Us", icon: <Info size={18} /> },
  { slug: "contact", title: "Contact Us", icon: <Mail size={18} /> },
  { slug: "shipping-policy", title: "Shipping Policy", icon: <Truck size={18} /> },
  { slug: "returns-refund-policy", title: "Returns & Exchanges", icon: <RefreshCcw size={18} /> },
  { slug: "privacy-policy", title: "Privacy Policy", icon: <Lock size={18} /> },
  { slug: "terms-conditions", title: "Terms & Conditions", icon: <FileText size={18} /> },
];

export default async function StaticPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const ALIAS_MAP: Record<string, string> = {
    "refund-policy": "returns-refund-policy",
    "terms-of-service": "terms-conditions",
    "contact-information": "contact",
  };
  const slug = ALIAS_MAP[rawSlug] || rawSlug;

  const currentLink = SIDEBAR_LINKS.find(link => link.slug === slug);
  const title = currentLink ? currentLink.title : slug.replace(/-/g, ' ');

  let content = null;
  
  switch(slug) {
    case "about-us":
      content = (
        <>
          <div className="relative w-full h-64 md:h-80 rounded-2xl overflow-hidden mb-10 shadow-sm border border-stone-200">
            <Image src="/harsh-beniwal/octopus/perfumes/images/overlord_lifestyle.png" alt="Octopus Perfumes India Craftsmanship" fill className="object-cover" />
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="text-white font-serif text-4xl md:text-5xl font-bold tracking-wide">Our Story</span>
            </div>
          </div>

          <h2>Authentic Perfumery for Indian Collectors (Updated 2026)</h2>
          <p>Octopus Perfumes (<a href="https://buyoctopusperfume.in" className="font-semibold text-[#9A7953] underline">buyoctopusperfume.in</a>, operated by Octopus Everlasting Gifts) is an Indian online fragrance retailer stocking over 16,400 genuine, factory-sealed bottles across <strong>431 Designer, Haute Niche, and Middle Eastern perfumery houses</strong> (including <strong>73 Middle Eastern houses</strong>)&mdash;alongside our flagship 50ML Eau De Parfum signature collection by Octopus Perfume.</p>
          <p>Every third-party fragrance dispatched from our facility ships in its original outer packaging with matching box-and-bottle batch numbers and GST invoicing, backed by verifiable distributor authorization documentation where established.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-10">
            <div className="bg-[#f7f7f7] p-8 rounded-[14px] border border-[#ebebeb]">
              <ShieldCheck className="text-[#9A7953] mb-4" size={32} />
              <h3 className="font-sans font-bold text-xl text-[#222222] mt-0 mb-2">Factory-Sealed Authenticity</h3>
              <p className="text-sm text-[#3f3f3f] mb-0">Every third-party fragrance ships in its original sealed outer packaging with verifiable batch codes on carton and glass flacon. We also offer clearly labelled decants and discovery sets where explicitly titled as discovery sets or samples.</p>
            </div>
            <div className="bg-[#f7f7f7] p-8 rounded-[14px] border border-[#ebebeb]">
              <Heart className="text-[#9A7953] mb-4" size={32} />
              <h3 className="font-sans font-bold text-xl text-[#222222] mt-0 mb-2">Insured India Delivery</h3>
              <p className="text-sm text-[#3f3f3f] mb-0">Prepaid orders across India ship free with protective cushioning and official Razorpay checkout. Transit-damaged or faulty deliveries qualify for replacement exchange under our Store Policy.</p>
            </div>
          </div>

          <h2>Published Distributor &amp; Authenticity Documentation</h2>
          <p>Transparency matters when shopping fragrances online in India. Alongside our batch-code verification checklist, Octopus Perfumes publishes verified importer/distributor authorization certificates directly on product galleries and below:</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-8">
            <div className="bg-[#FAF7F0] p-6 rounded-[14px] border border-[#E5D3B3]">
              <h3 className="font-sans font-bold text-lg text-[#242424] mt-0 mb-2">Emporio Armani — AJIO Luxe Certificate</h3>
              <p className="text-sm text-[#5C5954] mb-3">Authorized online retailer certification issued by <strong>AJIO Luxe (Reliance Retail Limited)</strong> covering genuine Emporio Armani fragrance stock on buyoctopusperfume.in (ID: AJRX-2128-LCIO908ZK).</p>
              <Link href="/images/emporio-armani-authorized-retailer-certificate.jpg" className="text-xs font-semibold text-[#9A7953] underline">
                View Emporio Armani Certificate →
              </Link>
            </div>
            <div className="bg-[#FAF7F0] p-6 rounded-[14px] border border-[#E5D3B3]">
              <h3 className="font-sans font-bold text-lg text-[#242424] mt-0 mb-2">Ahmed Al Maghribi — Sharaya Cosmocare Certificate</h3>
              <p className="text-sm text-[#5C5954] mb-3">Certificate of Authenticity issued by <strong>Sharaya Cosmocare Pvt. Ltd.</strong> (New Delhi), the authorized importer and distributor for Ahmed Al Maghribi in India across 318 stocked items.</p>
              <Link href="/images/ahmed-al-maghribi-authorized-retailer-certificate.jpg" className="text-xs font-semibold text-[#9A7953] underline">
                View Ahmed Al Maghribi Certificate →
              </Link>
            </div>
          </div>

          <h2>Quick Catalogue &amp; Buying Links</h2>
          <ul>
            <li><Link href="/collections/middle-eastern-perfumes" className="text-[#9A7953] font-semibold underline">Middle Eastern &amp; Arabic Perfumes India</Link> (73 houses: Lattafa, Rasasi, Armaf, Afnan, Ahmed Al Maghribi, French Avenue)</li>
            <li><Link href="/collections/designer-perfumes" className="text-[#9A7953] font-semibold underline">Original Designer Perfumes India</Link> (Dior, Giorgio Armani, YSL, Prada, Versace, Tom Ford, Hugo Boss)</li>
            <li><Link href="/collections/niche-perfumes" className="text-[#9A7953] font-semibold underline">Niche &amp; Haute Parfumerie</Link> (Creed, Parfums de Marly, Xerjoff, Amouage, Nishane, MFK)</li>
            <li><Link href="/collections/under-2000" className="text-[#9A7953] font-semibold underline">Best Perfumes Under ₹2,000</Link> &amp; <Link href="/collections/under-5000" className="text-[#9A7953] font-semibold underline">Best Perfumes Under ₹5,000</Link></li>
            <li><Link href="/journal/how-to-check-original-perfume-batch-code-india-2026" className="text-[#9A7953] font-semibold underline">How to Check Original Perfume Batch Codes in India (2026 Guide)</Link></li>
          </ul>

          <h2>Business &amp; Registered Office Details</h2>
          <div className="bg-[#f7f7f7] p-6 rounded-[14px] border border-[#ebebeb] my-6">
            <p className="font-bold text-stone-900 mb-2">Octopus Perfumes / Octopus Everlasting Gifts</p>
            <p className="mb-2 text-sm">Shri Shanta Sharnam<br />Tonk, Rajasthan, 304022<br />India</p>
            <p className="mb-0 text-sm text-stone-700 font-mono">
              <strong>CIN:</strong> U47722HR2025PTC133011<br />
              <strong>GSTIN:</strong> 06AAECO7617A1ZR
            </p>
          </div>
          <p>For general concierge or verification questions, email us at <a href="mailto:hello@buyoctopusperfume.in" className="font-semibold text-[#9A7953] underline">hello@buyoctopusperfume.in</a> (or <a href="mailto:support@buyoctopusperfume.in" className="font-semibold text-[#9A7953] underline">support@buyoctopusperfume.in</a> for existing orders).</p>
        </>
      );
      break;
    case "terms-conditions":
      content = (
        <>
          <p className="lead text-lg font-medium text-stone-500 mb-8">Please read these Terms &amp; Conditions carefully before browsing or placing an order on Octopus Perfumes (<strong>buyoctopusperfume.in</strong>). By placing an order, you confirm your agreement to all sourcing, fulfillment, and non-refundable purchase terms below.</p>
          
          <div className="space-y-8">
            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">1</span> Independent Retailer &amp; Multi-Channel Sourcing</h2>
              <p>Welcome to Octopus Perfumes (accessible at <strong>buyoctopusperfume.in</strong>, operated by Octopus Perfumes / Octopus Everlasting Gifts). We act strictly as a curated fragrance <strong>reseller and independent multi-brand retailer</strong>—we do <strong>not manufacture</strong> the international Designer, Niche, or Middle Eastern perfumes listed across our third-party catalog.</p>
              <p>Depending on domestic warehouse inventory, fragrances are either dispatched from ready stock in India or procured directly through international importers, authorized regional wholesalers, and Middle Eastern brand retailers in the GCC/UAE.</p>
            </div>
            
            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">2</span> Delivery &amp; Procurement Timelines (Up to 90 Days)</h2>
              <p>While ready-stock bottles ordinarily dispatch within 1–2 business days and arrive in 2–5 business days, <strong>delivery of certain imported perfumes, specialty editions, or items sourced from Middle Eastern brand retailers MAY take up to 90 calendar days</strong> due to cross-border procurement, customs clearance, and distributor allocation schedules.</p>
            </div>
            
            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">3</span> Strictly No Refunds or Returns (Exchange Only for Damaged / Faulty Products)</h2>
              <p>All completed sales on <strong>buyoctopusperfume.in</strong> are final. <strong>Monetary refunds and general/change-of-mind returns are strictly NOT applicable on our website.</strong> Once ordered, products are non-refundable.</p>
              <p>We provide <strong>exchange/replacement only for products that arrive physically damaged in transit or proven factory-faulty upon unboxing</strong>, provided a continuous unedited unboxing video is emailed to <a href="mailto:support@buyoctopusperfume.in" className="font-semibold text-[#9A7953] underline">support@buyoctopusperfume.in</a> within 7 calendar days of delivery.</p>
            </div>

            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">4</span> Payment Gateway &amp; Bank Disputes Restricted Strictly to Faulty Receipts</h2>
              <p><strong>No chargebacks, UPI complaints, bank reversals, or payment gateway disputes are acceptable unless you have received a physically damaged or factory-faulty product</strong> and have first given our Customer Care desk an opportunity to inspect continuous single-take unboxing proof for an exchange.</p>
              <p>Initiating payment disputes due to standard procurement/sourcing transit windows (up to 90 days for imported or Middle Eastern retailer items) or personal scent preference violates these binding Terms.</p>
            </div>

            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">5</span> Binding Acceptance Upon Making a Purchase</h2>
              <p><strong>By making a purchase on our platform (buyoctopusperfume.in), you expressly acknowledge, accept, and legally agree to all of these policies</strong>&mdash;specifically our sourced-item delivery window of up to 90 days, our no-refund / damaged-or-faulty-exchange-only rule, and our no-gateway/bank-dispute agreement.</p>
            </div>
            
            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">6</span> Pricing, Product Accuracy &amp; Intellectual Property</h2>
              <p>All product prices are listed in Indian Rupees (INR) inclusive of applicable taxes. Brand trademarks, house names, and product photography belong to their respective owners and are displayed strictly for identification of genuine retail stock. All custom layout, software, and curated site text remain the intellectual property of Octopus Perfumes under the Indian Copyright Act, 1957.</p>
            </div>
            
            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">7</span> Customer Support &amp; Dispute Jurisdiction</h2>
              <p>All orders and disputes are governed by the laws of India with jurisdiction in Rajasthan, India. For any order clarification, damaged-item exchange documentation, or support, contact <a href="mailto:support@buyoctopusperfume.in" className="font-semibold text-[#9A7953] underline">support@buyoctopusperfume.in</a>.</p>
            </div>
          </div>
        </>
      );
      break;
    case "returns-refund-policy":
      content = (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            <div className="bg-[#f7f7f7] p-6 rounded-[14px] flex flex-col items-center text-center border border-[#ebebeb]">
              <Banknote size={32} strokeWidth={1.5} className="text-[#9A7953] mb-3" />
              <span className="text-[10px] uppercase font-bold text-[#6a6a6a] tracking-wider mb-1">Refunds</span>
              <span className="font-bold text-lg text-[#222222]">Not Applicable</span>
            </div>
            <div className="bg-[#f7f7f7] p-6 rounded-[14px] flex flex-col items-center text-center border border-[#ebebeb]">
              <Box size={32} strokeWidth={1.5} className="text-[#9A7953] mb-3" />
              <span className="text-[10px] uppercase font-bold text-[#6a6a6a] tracking-wider mb-1">Returns</span>
              <span className="font-bold text-lg text-[#222222]">Not Applicable</span>
            </div>
            <div className="bg-[#f7f7f7] p-6 rounded-[14px] flex flex-col items-center text-center border border-[#ebebeb]">
              <RefreshCcw size={32} strokeWidth={1.5} className="text-[#9A7953] mb-3" />
              <span className="text-[10px] uppercase font-bold text-[#6a6a6a] tracking-wider mb-1">Damaged / Faulty</span>
              <span className="font-bold text-lg text-[#222222]">Exchange Only</span>
            </div>
            <div className="bg-[#f7f7f7] p-6 rounded-[14px] flex flex-col items-center text-center border border-[#ebebeb]">
              <Calendar size={32} strokeWidth={1.5} className="text-[#9A7953] mb-3" />
              <span className="text-[10px] uppercase font-bold text-[#6a6a6a] tracking-wider mb-1">Claim Window</span>
              <span className="font-bold text-lg text-[#222222]">7 Days</span>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-8 text-sm text-amber-950">
            <strong>Important Policy Notice:</strong> Monetary <strong>refunds and general returns are NOT applicable</strong> on buyoctopusperfume.in. Because perfumes are hygiene-sensitive, alcohol-based sealed goods—and many bottles are specially sourced from international importers or Middle Eastern retailers upon order—we strictly operate an <strong>Exchange-Only Policy limited exclusively to transit-damaged or faulty products</strong>.
          </div>

          <h2>1. No Refunds &amp; No General Returns</h2>
          <p>We do not issue cash, card, UPI, or store-credit refunds, nor accept general returns due to scent preference, blind-buy dissatisfaction, buyer&rsquo;s remorse, or sourcing transit wait times up to 90 days. Please review fragrance notes carefully before placing an order.</p>

          <h2>2. No Payment Gateway or Bank Disputes Before Receipt of a Faulty Product</h2>
          <p><strong>No disputes on the payment gateway (Razorpay / PayU), UPI app, or your issuing bank are permitted or acceptable until you have received your physical order and verified it arrived damaged or faulty.</strong> Raising pre-delivery disputes during procurement windows (up to 90 days on sourced imports) or for non-defective products violates the store terms accepted at checkout. Verified damaged or faulty deliveries must be reported with continuous unboxing video proof so our team can resolve them via direct replacement exchange.</p>

          <h2>3. Acceptance Upon Checkout</h2>
          <p><strong>By making a purchase on buyoctopusperfume.in, you confirm that you have read and agreed</strong> to this strict no-refund, damaged/faulty-exchange-only, up-to-90-day sourcing, and payment-dispute policy.</p>

          <h2>4. Eligibility for Exchange (Damaged or Faulty Products Only)</h2>
          <p>We will gladly provide a replacement <strong>exchange only</strong> under the following verified circumstances:</p>
          <ul className="list-disc pl-5 space-y-2 mt-3 mb-6">
            <li><strong>Transit Breakage or Leakage:</strong> The outer glass flacon arrived shattered, cracked, or heavily leaking inside the sealed shipment.</li>
            <li><strong>Factory-Faulty / Defective Atomizer:</strong> A sealed product exhibits an unusable, jammed, or broken sprayer mechanism right out of the box.</li>
            <li><strong>Wrong SKU Delivered:</strong> An incorrect fragrance was packed compared to your confirmed Order ID.</li>
          </ul>

          <h2>5. Mandatory Unboxing Video Requirement (7-Day Claim Window)</h2>
          <p>To prevent transit-claim fraud, all damaged or faulty product exchange claims must be reported within <strong>7 calendar days of delivery</strong> accompanied by an <strong>unedited, continuous single-take 360&deg; unboxing video</strong> starting from the intact shipping label on the sealed parcel through bottle inspection. Claims submitted without continuous unboxing video proof cannot be approved for exchange.</p>

          <h2>6. Exchange Processing &amp; Replacement Dispatch</h2>
          <p>Once verified by our quality desk, a pickup is scheduled for the damaged/faulty unit and a fresh replacement unit of the same item is dispatched at no additional cost (subject to our standard imported sourcing window where replenishment from a supplier is required).</p>

          <h2>7. How to Request a Damaged / Faulty Exchange</h2>
          <div className="bg-stone-50 p-6 rounded-xl border border-stone-200 mt-6">
            <p className="text-sm text-stone-700 mb-0">
              Email <a href="mailto:support@buyoctopusperfume.in" className="font-semibold text-[#9A7953] underline">support@buyoctopusperfume.in</a> within 7 days of delivery with your Order ID (<code>ORD-...</code>), clear photos of the damage, and the continuous unboxing video link or attachment.
            </p>
          </div>
        </>
      );
      break;
    case "shipping-policy":
      content = (
        <>
          <div className="flex flex-col md:flex-row justify-between items-center bg-[#f7f7f7] p-8 rounded-[14px] mb-10 gap-6 relative border border-[#ebebeb]">
             <div className="flex flex-col items-center text-center max-w-[200px] z-10 relative">
               <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 border border-[#ebebeb] shadow-airbnb">
                 <Box size={24} className="text-[#9A7953]" />
               </div>
               <h3 className="font-sans font-bold text-lg text-[#222222] mt-0 mb-2">1. Sourcing &amp; Inspection</h3>
               <p className="text-xs text-[#6a6a6a] leading-relaxed mb-0 font-medium">1–2d ready stock · Sourced imports procured on demand</p>
             </div>

             <div className="hidden md:block absolute top-16 left-1/4 right-1/4 h-[1px] bg-[#ebebeb] z-0"></div>

             <div className="flex flex-col items-center text-center max-w-[200px] z-10 relative">
               <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 border border-[#ebebeb] shadow-airbnb">
                 <Truck size={24} className="text-[#9A7953]" />
               </div>
               <h3 className="font-sans font-bold text-lg text-[#222222] mt-0 mb-2">2. Pan-India Dispatch</h3>
               <p className="text-xs text-[#6a6a6a] leading-relaxed mb-0 font-medium">Free prepaid insured shipping via express carriers</p>
             </div>

             <div className="flex flex-col items-center text-center max-w-[200px] z-10 relative">
               <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 border border-[#ebebeb] shadow-airbnb">
                 <CheckCircle2 size={24} className="text-[#9A7953]" />
               </div>
               <h3 className="font-sans font-bold text-lg text-[#222222] mt-0 mb-2">3. Delivery Window</h3>
               <p className="text-xs text-[#6a6a6a] leading-relaxed mb-0 font-medium">2–5d ready stock · Up to 90 days for sourced imports</p>
             </div>
          </div>

          <div className="bg-stone-50 border border-stone-200 rounded-xl p-5 mb-8 text-sm text-stone-800">
            <strong>Important Sourcing Notice (Up to 90 Days):</strong> Octopus Perfumes <strong>sources rather than manufactures</strong> international Designer, Niche, and Middle Eastern perfumes (with many bottles imported from overseas suppliers or procured directly through retail partners of Middle Eastern fragrance houses). While ready-in-stock orders normally arrive in 4–7 days, <strong>delivery of certain imported or specially sourced perfumes MAY take up to 90 days</strong>.
          </div>

          <h2>1. Nationwide Coverage &amp; Couriers</h2>
          <p>Octopus Perfumes ships across all serviceable PIN codes in India through major courier partners (including BlueDart, Delhivery, Xpressbees, and Shree Maruti Courier). International shipping outside India is currently unavailable.</p>

          <h2>2. Standard Stock vs. Sourced / Imported Item Timelines (Up to 90 Days)</h2>
          <p>Our catalog includes both domestically stocked bottles and specialized fragrances procured globally upon order:</p>
          <ul className="list-disc pl-5 space-y-2 mt-3 mb-6">
            <li><strong>Ready-to-Ship Domestic Stock:</strong> Packed in honeycomb cushioning after seal verification within <strong>1 to 2 business days</strong>, with standard pan-India courier transit of <strong>2 to 5 business days</strong>.</li>
            <li><strong>Imported Perfumes &amp; Middle Eastern Brand Retailer Sourcing:</strong> Because we do not manufacture third-party fragrances ourselves and rely on official importers, overseas stockists, and retail channels of Middle Eastern perfume brands (such as UAE/Saudi releases, niche bottles, and rare flankers), fulfillment and delivery of some items <strong>may take up to 90 calendar days</strong> depending on procurement batch arrival and customs clearance.</li>
          </ul>
          <p>Because orders enter active procurement immediately, refunds, cancellations, and payment gateway/bank disputes are not acceptable during sourcing or transit—<strong>by making a purchase on buyoctopusperfume.in, you agree to these up-to-90-day sourcing terms and our <Link href="/pages/returns-refund-policy" className="text-[#9A7953] font-semibold underline">Refund &amp; Exchange Policy</Link></strong>.</p>

          <h2>3. Shipping Charges</h2>
          <p>Standard pan-India shipping is <strong>free (₹0.00 INR)</strong> on all prepaid fragrance orders across buyoctopusperfume.in.</p>
        </>
      );
      break;
    case "cancellation-policy":
      content = (
        <>
          <div className="bg-red-50 text-red-900 p-6 rounded-xl border border-red-200 mb-8">
            <h3 className="font-serif text-xl font-bold mb-2 mt-0 flex items-center gap-2"><Lock size={20} /> 2-Hour Strict Window</h3>
            <p className="mb-0 text-sm">You may only cancel your order within exactly two (2) hours of successful payment or order placement.</p>
          </div>
          
          <h2>1. Extremely Strict Cancellation Window</h2>
          <p>Our entire operational pipeline is heavily automated to ensure that your everlasting gifts are crafted and delivered as swiftly as possible. Once an order for a personalized product is placed on our platform, the details are programmatically routed to our production facility, and raw materials are immediately allocated and cut.</p>
          <p>If two hours have elapsed since the order timestamp, the order is irrevocably locked into the production phase. At this point, the item has been permanently customized with your specific details, rendering it completely unsellable to any other customer. Therefore, we categorically will not accept, process, or entertain any cancellation requests beyond this 2-hour window under any circumstances.</p>
          
          <h2>2. How to Request a Cancellation</h2>
          <p>
            To request a cancellation within the permitted 2-hour window, you must immediately contact our emergency support team at{" "}
            <a href="mailto:support@buyoctopusperfume.in" className="font-semibold text-[#9A7953] underline">support@buyoctopusperfume.in</a>{" "}
            or reply directly to your order confirmation email with the subject line <strong>&ldquo;URGENT CANCELLATION: Order #YourOrderID&rdquo;</strong>.
          </p>
        </>
      );
      break;
    case "privacy-policy":
      content = (
        <>
          <p className="lead text-lg font-medium text-stone-500 mb-8">Your privacy is critically important to us. This policy explains how we collect, use, and protect your personal information.</p>
          
          <h2>1. Introduction to Data Privacy</h2>
          <p>At Octopus Perfumes (<strong>buyoctopusperfume.in</strong>, operated by Octopus Everlasting Gifts), we respect your privacy and are committed to safeguarding your personal data. This Privacy Policy explains how we collect, store, process, and protect customer information across India in compliance with applicable Indian data protection and e-commerce regulations.</p>

          <h2>2. Comprehensive Data Collection Protocols</h2>
          <p>To fulfill orders—whether dispatched from domestic ready stock or procured via international/Middle Eastern import sourcing—we collect:</p>
          <ul className="list-disc pl-5 space-y-2 mt-4 mb-8">
            <li><strong>Identity and Contact Data:</strong> Includes your full name, billing address, delivery address, email address, and telephone numbers.</li>
            <li><strong>Financial Data:</strong> Processed securely via PCI-DSS compliant payment gateways (Razorpay / PayU); we do not store your raw credit card numbers or UPI PINs on our servers.</li>
            <li><strong>Order &amp; Verification Data:</strong> Delivery tracking records, unboxing videos/images submitted strictly for damaged or faulty product exchange claims, and customer support correspondence.</li>
            <li><strong>Technical Data:</strong> Encompasses your IP address, browser type and version, time zone setting, location, and operating system.</li>
          </ul>

          <h2>3. Purpose and Utilization of Your Data</h2>
          <p>We deploy your personal data strictly for legitimate business purposes. Primarily, we use it to process and deliver your orders, manage payments, and collect fees. Furthermore, we analyze Technical and Usage Data using advanced analytics to optimize our website layout, improve our algorithms for product recommendations, and deliver highly relevant content.</p>

          <h2>4. Data Security Infrastructure</h2>
          <p>We have implemented an array of robust, enterprise-grade security measures to prevent your personal data from being accidentally lost, altered, disclosed, or accessed in an unauthorized manner. Our databases are secured behind complex firewalls, and all data transmitted between your browser and our servers is encrypted using industry-standard SSL/TLS protocols.</p>

          <h2>5. Privacy Support & Grievance Redressal</h2>
          <p>
            If you have questions, concerns, or requests regarding this Privacy Policy or your personal information, please reach out directly to our dedicated support team at{" "}
            <a href="mailto:hello@buyoctopusperfume.in" className="font-semibold text-[#9A7953] underline">hello@buyoctopusperfume.in</a>.
          </p>
        </>
      );
      break;
    case "contact":
      content = (
        <>
          <p className="lead text-lg font-medium text-stone-500 mb-6">We are here to help. Submit our direct inquiry form below or chat live with Ayesha to reach our customer care desk immediately.</p>

          <ContactFormClient />
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-10">
            <div className="bg-[#f7f7f7] p-8 rounded-[14px] border border-[#ebebeb] flex flex-col items-center text-center">
              <Mail className="text-[#9A7953] mb-4" size={32} />
              <h3 className="font-sans font-bold text-xl text-[#222222] mt-0 mb-2">Email Support</h3>
              <p className="text-sm text-[#6a6a6a] mb-4">For sourcing status checks, damaged/faulty product exchange claims (with unboxing video), and corporate gifting inquiries, email us at:</p>
              <a href="mailto:support@buyoctopusperfume.in" className="font-semibold text-[#9A7953] text-lg hover:underline">support@buyoctopusperfume.in</a>
              <p className="text-xs text-[#6a6a6a] mt-2 mb-0">General &amp; Brand Inquiries: <a href="mailto:hello@buyoctopusperfume.in" className="font-semibold text-[#9A7953] hover:underline">hello@buyoctopusperfume.in</a></p>
              <p className="text-xs text-[#929292] mt-4 mb-0">We aim to reply promptly within 24 hours.</p>
            </div>
            
            <div className="bg-[#f7f7f7] p-8 rounded-[14px] border border-[#ebebeb] flex flex-col items-center text-center">
              <div className="relative mb-3">
                <img
                  src="/images/ayesha-concierge.jpg"
                  alt="Ayesha — Octopus Perfumes Live Concierge"
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-full object-cover border-2 border-[#9A7953]/60 shadow-sm"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-[#f7f7f7]"
                />
              </div>
              <h3 className="font-sans font-bold text-xl text-[#222222] mt-0 mb-2">Live Chat with Ayesha</h3>
              <p className="text-sm text-[#6a6a6a] mb-4">Need instant help with fragrance recommendations, sourcing timelines, tracking your order, or exchange rules? Chat live 24/7 with Ayesha, our dedicated Client Concierge.</p>
              <OpenLiveChatButton label="Chat Live with Ayesha" />
              <p className="text-xs text-[#929292] mt-4 mb-0">Instant responses · Online now</p>
            </div>
          </div>
          
          <h2>Corporate Headquarters</h2>
          <p>If you wish to send us mail, corporate inquiries, or written correspondence, please use our registered address below:</p>
          <div className="bg-[#f7f7f7] p-6 rounded-[14px] border border-[#ebebeb] my-6">
            <p className="font-bold text-[#222222] mb-2">Octopus Everlasting Gifts</p>
            <p className="mb-0 text-sm leading-relaxed text-[#3f3f3f]">
              Shri Shanta Sharnam<br />
              Tonk, Rajasthan, 304022<br />
              India
            </p>
          </div>
          <p className="text-sm text-[#6a6a6a] mt-8">Note: This address is strictly for corporate correspondence and verified damaged/faulty exchange processing. We do not operate a physical retail storefront at this location.</p>
        </>
      );
      break;
    default:
      notFound();
  }

  return (
    <div className="bg-white min-h-screen pt-12 pb-32">
      <div className="mx-auto max-w-[1280px] px-6 md:px-12">
        <div className="flex flex-col lg:flex-row gap-12">
          
          {/* Sidebar Navigation */}
          <div className="w-full lg:w-1/4 shrink-0">
            <div className="sticky top-28 bg-white rounded-[14px] border border-[#ebebeb] p-6 shadow-airbnb">
              <h3 className="font-bold text-lg text-[#222222] mb-6 pb-4 border-b border-[#ebebeb]">Legal & Policies</h3>
              <nav className="flex flex-col gap-2">
                {SIDEBAR_LINKS.map((link) => (
                  <Link 
                    key={link.slug} 
                    href={`/pages/${link.slug}`}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      slug === link.slug 
                        ? 'bg-[#9A7953] text-white font-medium shadow-sm' 
                        : 'text-[#222222] hover:bg-[#f7f7f7]'
                    }`}
                  >
                    {link.icon}
                    <span className="text-sm font-medium">{link.title}</span>
                  </Link>
                ))}
              </nav>
              
              <div className="mt-8 pt-6 border-t border-[#ebebeb]">
                <p className="text-xs text-[#6a6a6a] font-normal leading-relaxed mb-2">Need help? Our support team is available to assist you with any questions.</p>
                <a href="mailto:support@buyoctopusperfume.in" className="text-xs font-semibold text-[#9A7953] block mb-1 hover:underline">
                  support@buyoctopusperfume.in
                </a>
                <a href="mailto:hello@buyoctopusperfume.in" className="text-xs font-medium text-[#6a6a6a] block mb-3 hover:underline">
                  hello@buyoctopusperfume.in
                </a>
                <Link href="/pages/contact" className="text-xs font-semibold text-[#242424] flex items-center gap-1 hover:gap-2 transition-all">
                  Contact Support <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="w-full lg:w-3/4">
            <div className="bg-white rounded-[14px] p-8 md:p-12 border border-[#ebebeb] shadow-airbnb">
              <div className="mb-8 pb-4 border-b border-[#ebebeb]">
                <h1 className="font-bold text-2xl md:text-3xl text-[#222222] mb-2">
                  {title}
                </h1>
                {["privacy-policy", "terms-conditions", "returns-refund-policy", "shipping-policy"].includes(slug) && (
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9A7953] mb-0">
                    Last Updated: 29 November 2026
                  </p>
                )}
              </div>

              <div className="prose prose-stone prose-lg prose-p:leading-relaxed prose-p:text-justify prose-p:mb-6 prose-headings:font-bold prose-headings:text-[#222222] prose-headings:mt-8 prose-headings:mb-4 max-w-none text-[#3f3f3f]">
                {content}
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
