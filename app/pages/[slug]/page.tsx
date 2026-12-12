import fs from "fs";
import path from "path";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Truck, RefreshCcw, Heart, Info, FileText, Lock, Box, Banknote, Calendar, CheckCircle2, Mail, Phone } from "lucide-react";

// Pure Static Site Generation (SSG)
export const dynamicParams = true;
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
      title: "About Octopus Perfumes India | Authentic Fragrances & Batch Verification",
      description:
        "Learn about Octopus Perfumes India — our authenticity commitment, factory-sealed fragrance curation across 430+ houses, and the Harsh Beniwal × Octopus 50ML EDP line.",
    },
    contact: {
      title: "Contact Octopus Perfumes Support | India Fragrance Concierge",
      description:
        "Reach Octopus Perfumes India customer care at hurkinds@gmail.com for order tracking, batch verification, prepaid delivery questions, and return requests.",
    },
    "shipping-policy": {
      title: "Shipping Policy India | Free Pan-India Express Delivery | Octopus Perfumes",
      description:
        "Complimentary pan-India prepaid shipping: 1–2 business days dispatch handling and 2–5 business days insured transit across India with protective honeycomb packaging.",
    },
    "returns-refund-policy": {
      title: "Returns & Refund Policy (7-Day Sealed Guarantee) | Octopus Perfumes",
      description:
        "Unopened, cellophane-sealed products are eligible for return or exchange within 7 days of delivery with zero restocking fees across India.",
    },
    "privacy-policy": {
      title: "Privacy Policy | Octopus Perfumes India",
      description:
        "Read how Octopus Perfumes India collects, secures, and protects your order, shipping, and encrypted Razorpay payment information.",
    },
    "terms-conditions": {
      title: "Terms & Conditions | Octopus Perfumes India",
      description:
        "Official Terms & Conditions governing orders, pricing in INR, product descriptions, and returns at octopusperfume.in.",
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
      canonical: `https://octopusperfume.in/pages/${slug}`,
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

          <h2>Authentic Perfumery for Indian Collectors</h2>
          <p>Octopus Perfumes (octopusperfume.in) is an Indian online fragrance store stocking over 16,400 genuine, factory-sealed bottles across 430+ Designer, Haute Niche, and Middle Eastern perfumery houses—alongside our in-house 50ML Eau De Parfum collaboration with Harsh Beniwal.</p>
          <p>Every unit dispatched from our facility undergoes physical seal and batch-code inspection so collectors across India can shop designer staples like Dior, Prada, Giorgio Armani, and Yves Saint Laurent or UAE favourites from Rasasi, Lattafa, Armaf, and Afnan with full transparency.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-10">
            <div className="bg-[#f7f7f7] p-8 rounded-[14px] border border-[#ebebeb]">
              <ShieldCheck className="text-[#9A7953] mb-4" size={32} />
              <h3 className="font-sans font-bold text-xl text-[#222222] mt-0 mb-2">Factory-Sealed Authenticity</h3>
              <p className="text-sm text-[#3f3f3f] mb-0">Every third-party fragrance ships in its original sealed outer packaging with verifiable batch codes on carton and glass flacon. We do not fill unsealed decants inside full-bottle listings.</p>
            </div>
            <div className="bg-[#f7f7f7] p-8 rounded-[14px] border border-[#ebebeb]">
              <Heart className="text-[#9A7953] mb-4" size={32} />
              <h3 className="font-sans font-bold text-xl text-[#222222] mt-0 mb-2">Insured India Delivery</h3>
              <p className="text-sm text-[#3f3f3f] mb-0">Orders ship wrapped in protective cushioning with free pan-India prepaid delivery, backed by our 7-day unopened return guarantee.</p>
            </div>
          </div>

          <h2>Business &amp; Registered Office Details</h2>
          <div className="bg-[#f7f7f7] p-6 rounded-[14px] border border-[#ebebeb] my-6">
            <p className="font-bold text-stone-900 mb-2">Octopus Perfumes / Octopus Everlasting Gifts</p>
            <p className="mb-0 text-sm">Shri Shanta Sharnam<br />Tonk, Rajasthan, 304022<br />India</p>
          </div>
          <p>For order assistance or verification questions, email our concierge desk at <a href="mailto:hurkinds@gmail.com" className="font-semibold text-[#9A7953] underline">hurkinds@gmail.com</a>.</p>
        </>
      );
      break;
    case "terms-conditions":
      content = (
        <>
          <p className="lead text-lg font-medium text-stone-500 mb-8">Please read these Terms and Conditions carefully before using the Octopus Everlasting Gifts website.</p>
          
          <div className="space-y-8">
            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">1</span> Comprehensive Introduction</h2>
              <p>Welcome to Octopus Perfumes (accessible at octopusperfume.in). These comprehensive Terms and Conditions (&ldquo;Terms&rdquo;, &ldquo;Agreement&rdquo;) constitute a legally binding contract between you (the &ldquo;User&rdquo;, &ldquo;Customer&rdquo;, &ldquo;Visitor&rdquo;) and Octopus Perfumes (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;, &ldquo;the Company&rdquo;). By accessing, browsing, registering an account, or placing an order on our platform, you categorically acknowledge that you have read, understood, and unequivocally agreed to be bound by these Terms in their entirety. If you harbor any objections to these Terms, you are explicitly prohibited from using our services and must immediately cease all access to the platform.</p>
            </div>
            
            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">2</span> Intellectual Property</h2>
              <p>The entire contents of the Octopus Everlasting Gifts website—including but not limited to textual content, graphical assets, logos, button icons, high-resolution imagery, audio clips, digital downloads, data compilations, and proprietary software—are the exclusive intellectual property of Octopus Everlasting Gifts or its certified content suppliers. These assets are protected under the Indian Copyright Act, 1957, as well as international copyright and trademark laws.</p>
            </div>
            
            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">3</span> Detailed Product Descriptions</h2>
              <p>While we expend extraordinary effort to ensure the absolute accuracy of all product descriptions, high-definition imagery, and pricing information, the Company does not warrant that product descriptions or other content is completely error-free, current, or reliable. All prices are listed in Indian Rupees (INR) and are inclusive of applicable taxes unless stated otherwise.</p>
            </div>
            
            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">4</span> Bespoke Personalization Policies</h2>
              <p>As our core offering relies on customization, you are solely responsible for ensuring the absolute accuracy of all personalization inputs (e.g., names, dates, spelling, grammar) submitted during the checkout process. Octopus Everlasting Gifts will not be held liable for typographical errors submitted by the customer.</p>
            </div>
            
            <div>
              <h2 className="flex items-center gap-3"><span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#9A7953] text-white text-sm font-bold">5</span> Customer Support & Contact</h2>
              <p>For any inquiries, feedback, or assistance regarding our terms or services, please contact our support team at <a href="mailto:hurkinds@gmail.com" className="font-semibold text-[#9A7953] underline">hurkinds@gmail.com</a>.</p>
            </div>
          </div>
        </>
      );
      break;
    case "returns-refund-policy":
      content = (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
            <div className="bg-[#f7f7f7] p-6 rounded-[14px] flex flex-col items-center text-center border border-[#ebebeb]">
              <Calendar size={32} strokeWidth={1.5} className="text-[#9A7953] mb-3" />
              <span className="text-[10px] uppercase font-bold text-[#6a6a6a] tracking-wider mb-1">Return Window</span>
              <span className="font-bold text-lg text-[#222222]">7 Days</span>
            </div>
            <div className="bg-[#f7f7f7] p-6 rounded-[14px] flex flex-col items-center text-center border border-[#ebebeb]">
              <RefreshCcw size={32} strokeWidth={1.5} className="text-[#9A7953] mb-3" />
              <span className="text-[10px] uppercase font-bold text-[#6a6a6a] tracking-wider mb-1">Exchanges</span>
              <span className="font-bold text-lg text-[#222222]">Accepted</span>
            </div>
            <div className="bg-[#f7f7f7] p-6 rounded-[14px] flex flex-col items-center text-center border border-[#ebebeb]">
              <Box size={32} strokeWidth={1.5} className="text-[#9A7953] mb-3" />
              <span className="text-[10px] uppercase font-bold text-[#6a6a6a] tracking-wider mb-1">Return Shipping</span>
              <span className="font-bold text-lg text-[#222222]">Free Return</span>
            </div>
            <div className="bg-[#f7f7f7] p-6 rounded-[14px] flex flex-col items-center text-center border border-[#ebebeb]">
              <Banknote size={32} strokeWidth={1.5} className="text-[#9A7953] mb-3" />
              <span className="text-[10px] uppercase font-bold text-[#6a6a6a] tracking-wider mb-1">Restocking Fee</span>
              <span className="font-bold text-lg text-[#222222]">Zero Fee</span>
            </div>
          </div>

          <h2>1. Returns &amp; Exchanges Overview</h2>
          <p>At Octopus Perfumes (octopusperfume.in), you may request a return or exchange within <strong>7 days</strong> of delivery for unopened, factory-sealed items or damaged-in-transit / incorrect orders.</p>

          <h2>2. Return &amp; Exchange Window</h2>
          <p>Return or exchange requests must be submitted within <strong>7 calendar days</strong> of confirmed courier delivery. For transit breakage or leakage claims, please share a continuous single-take unboxing video from parcel label to bottle inspection.</p>

          <h2>3. Product Condition Requirements</h2>
          <p>Returned fragrances must be in <strong>New, unopened condition</strong> with original cellophane outer wrap, box, and intact seals. Used or sprayed bottles cannot be restocked for hygiene and integrity reasons unless physically defective upon unboxing.</p>

          <h2>4. Return Method &amp; Fee Structure</h2>
          <p>Eligible returns are collected via courier pickup or prepaid return label at <strong>no return cost</strong> and <strong>zero restocking fees</strong>.</p>

          <h2>5. Refund Processing Timeline</h2>
          <p>Once the returned parcel passes seal inspection at our warehouse, refunds are initiated within 2–3 business days back to the original prepaid payment method (UPI, card, or bank account).</p>

          <h2>6. How to Initiate a Return</h2>
          <div className="bg-stone-50 p-6 rounded-xl border border-stone-200 mt-6">
            <p className="text-sm text-stone-700 mb-0">
              Email <a href="mailto:hurkinds@gmail.com" className="font-semibold text-[#9A7953] underline">hurkinds@gmail.com</a> with your Order ID (`ORD-...`), clear product photos (sealed box or damage details), and preferred pickup address.
            </p>
          </div>
        </>
      );
      break;
    case "shipping-policy":
      content = (
        <>
          <div className="flex flex-col md:flex-row justify-between items-center bg-[#f7f7f7] p-8 rounded-[14px] mb-12 gap-6 relative border border-[#ebebeb]">
             <div className="flex flex-col items-center text-center max-w-[200px] z-10 relative">
               <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 border border-[#ebebeb] shadow-airbnb">
                 <Box size={24} className="text-[#9A7953]" />
               </div>
               <h3 className="font-sans font-bold text-lg text-[#222222] mt-0 mb-2">1. Handling</h3>
               <p className="text-xs text-[#6a6a6a] leading-relaxed mb-0 font-medium">1–2 business days dispatch preparation</p>
             </div>

             <div className="hidden md:block absolute top-16 left-1/4 right-1/4 h-[1px] bg-[#ebebeb] z-0"></div>

             <div className="flex flex-col items-center text-center max-w-[200px] z-10 relative">
               <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 border border-[#ebebeb] shadow-airbnb">
                 <Truck size={24} className="text-[#9A7953]" />
               </div>
               <h3 className="font-sans font-bold text-lg text-[#222222] mt-0 mb-2">2. Dispatch</h3>
               <p className="text-xs text-[#6a6a6a] leading-relaxed mb-0 font-medium">Shipped pan-India via express couriers</p>
             </div>

             <div className="flex flex-col items-center text-center max-w-[200px] z-10 relative">
               <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 border border-[#ebebeb] shadow-airbnb">
                 <CheckCircle2 size={24} className="text-[#9A7953]" />
               </div>
               <h3 className="font-sans font-bold text-lg text-[#222222] mt-0 mb-2">3. Delivery</h3>
               <p className="text-xs text-[#6a6a6a] leading-relaxed mb-0 font-medium">2–5 business days across India</p>
             </div>
          </div>

          <h2>1. Nationwide Coverage &amp; Couriers</h2>
          <p>Octopus Perfumes ships across all serviceable PIN codes in India through major courier partners (including BlueDart, Delhivery, Xpressbees, and Shree Maruti Courier). International shipping outside India is currently unavailable.</p>

          <h2>2. Handling &amp; Transit Timelines</h2>
          <p>In-stock perfume orders go through seal verification and honeycomb bubble-wrap packing within <strong>1 to 2 business days</strong>. Standard pan-India transit takes <strong>2 to 5 business days</strong> across metro and tier-1/2/3 cities.</p>

          <h2>3. Shipping Charges</h2>
          <p>Standard pan-India shipping is <strong>free (₹0.00 INR)</strong> on all prepaid fragrance orders across octopusperfume.in.</p>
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
            <a href="mailto:hurkinds@gmail.com" className="font-semibold text-[#9A7953] underline">hurkinds@gmail.com</a>{" "}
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
          <p>At Octopus Everlasting Gifts, we respect your privacy and are deeply committed to protecting your personal data. This extensive Privacy Policy outlines our rigorous practices regarding the collection, utilization, secure storage, and disclosure of your information when you interact with our platform, octopusperfume.in. By utilizing our services, you grant explicit consent to the data practices described in this document, which complies with the prevailing data protection regulations in India.</p>

          <h2>2. Comprehensive Data Collection Protocols</h2>
          <p>To provide you with a frictionless, highly personalized e-commerce experience, we systematically collect various categories of data:</p>
          <ul className="list-disc pl-5 space-y-2 mt-4 mb-8">
            <li><strong>Identity and Contact Data:</strong> Includes your full name, billing address, delivery address, email address, and telephone numbers.</li>
            <li><strong>Financial Data:</strong> Processed securely via our PCI-DSS compliant payment gateways (Razorpay / PayU); we do not store your raw credit card numbers or UPI PINs on our servers.</li>
            <li><strong>Technical Data:</strong> Encompasses your IP address, browser type and version, time zone setting, location, and operating system.</li>
          </ul>

          <h2>3. Purpose and Utilization of Your Data</h2>
          <p>We deploy your personal data strictly for legitimate business purposes. Primarily, we use it to process and deliver your orders, manage payments, and collect fees. Furthermore, we analyze Technical and Usage Data using advanced analytics to optimize our website layout, improve our algorithms for product recommendations, and deliver highly relevant content.</p>

          <h2>4. Data Security Infrastructure</h2>
          <p>We have implemented an array of robust, enterprise-grade security measures to prevent your personal data from being accidentally lost, altered, disclosed, or accessed in an unauthorized manner. Our databases are secured behind complex firewalls, and all data transmitted between your browser and our servers is encrypted using industry-standard SSL/TLS protocols.</p>

          <h2>5. Privacy Support & Grievance Redressal</h2>
          <p>
            If you have questions, concerns, or requests regarding this Privacy Policy or your personal information, please reach out directly to our dedicated support team at{" "}
            <a href="mailto:hurkinds@gmail.com" className="font-semibold text-[#9A7953] underline">hurkinds@gmail.com</a>.
          </p>
        </>
      );
      break;
    case "contact":
      content = (
        <>
          <p className="lead text-lg font-medium text-stone-500 mb-8">We are here to help. Reach out to our dedicated support team with any questions, concerns, or bespoke gifting requests.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-10">
            <div className="bg-[#f7f7f7] p-8 rounded-[14px] border border-[#ebebeb] flex flex-col items-center text-center">
              <Mail className="text-[#9A7953] mb-4" size={32} />
              <h3 className="font-sans font-bold text-xl text-[#222222] mt-0 mb-2">Email Support</h3>
              <p className="text-sm text-[#6a6a6a] mb-4">For order inquiries, cancellations (within 2 hours), and general questions, email us at:</p>
              <a href="mailto:hurkinds@gmail.com" className="font-semibold text-[#9A7953] text-lg hover:underline">hurkinds@gmail.com</a>
              <p className="text-xs text-[#929292] mt-4 mb-0">We aim to reply promptly within 24 hours.</p>
            </div>
            
            <div className="bg-[#f7f7f7] p-8 rounded-[14px] border border-[#ebebeb] flex flex-col items-center text-center">
              <Phone className="text-[#9A7953] mb-4" size={32} />
              <h3 className="font-sans font-bold text-xl text-[#222222] mt-0 mb-2">Phone Support</h3>
              <p className="text-sm text-[#6a6a6a] mb-4">Need immediate assistance? Our customer support agents are available Monday to Saturday (10 AM - 6 PM IST):</p>
              <a href="tel:+919876543210" className="font-semibold text-[#9A7953] text-lg hover:underline">+91 98765 43210</a>
              <p className="text-xs text-[#929292] mt-4 mb-0">Standard call rates apply.</p>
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
          <p className="text-sm text-[#6a6a6a] mt-8">Note: This address is strictly for corporate correspondence and returns processing. We do not operate a physical retail storefront at this location.</p>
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
                <a href="mailto:hurkinds@gmail.com" className="text-xs font-semibold text-[#9A7953] block mb-3 hover:underline">
                  hurkinds@gmail.com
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
              <h1 className="font-bold text-2xl md:text-3xl text-[#222222] mb-8 pb-4 border-b border-[#ebebeb]">
                {title}
              </h1>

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
