import Link from "@/components/HoverLink";
import { Authentic, Truck, Gift, Lock } from "@/components/icons";

const FOOTER_COLUMNS = [
  {
    heading: "Shop Catalog",
    links: [
      { label: "All Perfumes", href: "/collections/all" },
      { label: "Bestsellers", href: "/collections/bestsellers" },
      { label: "New Arrivals", href: "/collections/new-arrivals" },
      { label: "Perfumes for Men", href: "/collections/men" },
      { label: "Perfumes for Women", href: "/collections/women" },
      { label: "Unisex Signatures", href: "/collections/unisex" },
      { label: "Miniatures & Vials", href: "/collections/miniatures" },
      { label: "Gift Sets & Coffrets", href: "/collections/gift-sets" },
    ],
  },
  {
    heading: "Fragrance Houses",
    links: [
      { label: "Brands Directory A–Z", href: "/brands" },
      { label: "Octopus Perfume", href: "/harsh-beniwal/octopus/perfumes" },
      { label: "Rasasi Hawas Discovery Set", href: "/rasasi-hawas-discovery-set" },
      { label: "French Avenue Eau De Brun", href: "/french-avenue-eau-de-brun" },
      { label: "Rasasi Hawas Collection", href: "/collections/rasasi-hawas-collection" },
      { label: "Middle Eastern Houses", href: "/collections/middle-eastern-perfumes" },
      { label: "Designer Classics", href: "/collections/designer-perfumes" },
      { label: "Niche Perfumery", href: "/collections/niche-perfumes" },
      { label: "Lattafa", href: "/brands/lattafa" },
      { label: "Rasasi", href: "/brands/rasasi" },
      { label: "Armaf", href: "/brands/armaf" },
      { label: "Ahmed Al Maghribi", href: "/brands/ahmed-al-maghribi" },
      { label: "Christian Dior", href: "/brands/christian-dior" },
    ],
  },
  {
    heading: "Notes & Occasions",
    links: [
      { label: "Amber, Oud & Resin", href: "/collections/amber-oud" },
      { label: "Woody & Vetiver", href: "/collections/woody" },
      { label: "Citrus & Fresh", href: "/collections/citrus-fresh" },
      { label: "Office & Daily Wear", href: "/collections/office" },
      { label: "Date Night & Evening", href: "/collections/date-night" },
      { label: "Best Under ₹2,000", href: "/collections/under-2000" },
      { label: "Best Under ₹5,000", href: "/collections/under-5000" },
      { label: "Men's Under ₹2,000", href: "/collections/men-under-2000" },
      { label: "Men's Under ₹5,000", href: "/collections/men-under-5000" },
      { label: "Under ₹1,500", href: "/collections/under-1500" },
      { label: "₹1,500 – ₹3,000", href: "/collections/1500-to-3000" },
    ],
  },
  {
    heading: "Client Care",
    links: [
      { label: "Bulk & Corporate Orders (Up to 35% OFF)", href: "/bulk-orders" },
      { label: "Bulk Desk (bulkorders@buyoctopusperfume.in)", href: "mailto:bulkorders@buyoctopusperfume.in" },
      { label: "Contact & Support", href: "/pages/contact" },
      { label: "Support (support@buyoctopusperfume.in)", href: "mailto:support@buyoctopusperfume.in" },
      { label: "Concierge (hello@buyoctopusperfume.in)", href: "mailto:hello@buyoctopusperfume.in" },
      { label: "Perfume Prices in India", href: "/perfume-prices-india" },
      { label: "Fragrance Journal", href: "/journal" },
      { label: "Middle Eastern Guide", href: "/journal/where-to-buy-original-middle-eastern-perfumes-india-2026" },
      { label: "Men's Under ₹2K/₹5K Guide", href: "/journal/best-long-lasting-perfumes-for-men-india-under-2000-5000-2026" },
      { label: "Batch Code Check Guide", href: "/journal/how-to-check-original-perfume-batch-code-india-2026" },
      { label: "About Octopus", href: "/pages/about-us" },
      { label: "Track Your Order", href: "/track" },
      { label: "My Account & Orders", href: "/account" },
      { label: "Shopping Bag", href: "/cart" },
      { label: "Search Perfumes", href: "/search" },
      { label: "Shipping Policy", href: "/pages/shipping-policy" },
      { label: "Exchange & Refund Policy", href: "/pages/returns-refund-policy" },
      { label: "Privacy Policy", href: "/pages/privacy-policy" },
      { label: "Terms & Conditions", href: "/pages/terms-conditions" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-canvas">
      {/* Restraint Service Pillars Above Dark Footer */}
      <div className="bg-surface border-b border-line">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Authentic,
              title: "100% Original Sealed",
              desc: "Factory cellophane sealed bottles with verifiable batch codes across every house",
            },
            {
              icon: Truck,
              title: "Free Pan-India Shipping",
              desc: "Ready stock 2–5 days · Sourced imported & Middle Eastern items may take up to 90 days",
            },
            {
              icon: Gift,
              title: "Free Naseem Aqua 10ML Decant",
              desc: "Complimentary Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men & Women on every order",
            },
            {
              icon: Lock,
              title: "Prepaid Razorpay · Exchange Only",
              desc: "No refunds or general returns — exchanges apply only to damaged or faulty items",
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-canvas border border-line flex items-center justify-center shrink-0 text-brand-ink">
                  <Icon size={17} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink">
                    {pillar.title}
                  </p>
                  <p className="text-xs text-muted mt-0.5 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Dark Luxury Footer */}
      <div className="bg-night text-[#E8E6E1]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10">
            {/* Editorial Brand Summary */}
            <div className="lg:col-span-2 space-y-4">
              <div>
                <p className="font-display text-2xl font-semibold text-white">
                  OCTOPUS
                </p>
                <p className="text-xs text-brand-light mt-0.5">
                  Fine Fragrances India
                </p>
              </div>
              <p className="text-xs text-[#B5B0A8] leading-relaxed max-w-sm">
                India&apos;s destination for factory-sealed Designer, Haute Niche, and Middle Eastern Extraits alongside the 25%+ French oil Octopus Perfume signature series.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-[6px] border border-[#35312D] bg-[#282522] text-xs">
                <span className="text-[#B5B0A8]">Prepaid Code:</span>
                <strong className="text-white">OCTOPUS5</strong>
                <span className="text-brand-light">(5% OFF on ₹5,000+)</span>
              </div>
              <div className="pt-2 flex flex-col gap-1 text-xs text-[#B5B0A8]">
                <span className="text-xs text-brand-light font-semibold">Concierge &amp; Support Desk</span>
                <a href="mailto:support@buyoctopusperfume.in" className="self-start min-h-6 leading-6 text-white hover:text-brand-light font-medium transition-colors">
                  support@buyoctopusperfume.in
                </a>
                <a href="mailto:hello@buyoctopusperfume.in" className="self-start min-h-6 leading-6 text-[#D4CFC7] hover:text-brand-light transition-colors">
                  hello@buyoctopusperfume.in
                </a>
              </div>
            </div>

            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className="text-xs font-semibold text-brand-light mb-4">
                  {col.heading}
                </h3>
                <ul className="space-y-2.5">
                  {col.links.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="text-xs text-[#D4CFC7] hover:text-white transition-colors [overflow-wrap:anywhere]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Dedicated Bottom-Most Bulk Order & Corporate Gifting Promotion Banner */}
          <div className="mt-10 rounded-[14px] border border-[#3B342C] bg-gradient-to-r from-[#27221D] via-[#221E1A] to-[#29231C] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-brand-light">
                <Gift size={13} /> Corporate Gifting, Wedding Favors &amp; Wholesale Desk
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-white">
                Ordering 10+ Bottles? Unlock Up to 35% OFF + Free Bonus Bottles &amp; Testers
              </h3>
              <p className="text-xs sm:text-sm text-[#C8C2B8] leading-relaxed">
                Get massive tiered wholesale discounts, complimentary extra fragrance bottles, custom gift cards, multi-address pan-India dispatch &amp; B2B GST tax invoices. Dedicated Bulk Email:{" "}
                <a href="mailto:bulkorders@buyoctopusperfume.in" className="font-semibold text-brand-light underline hover:text-white">
                  bulkorders@buyoctopusperfume.in
                </a>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/bulk-orders"
                className="inline-flex items-center justify-center rounded-lg bg-brand-ink hover:bg-[#B08D63] text-white text-xs font-bold px-6 py-3.5 transition-colors shadow-sm"
              >
                Get Bulk Quote &amp; Deals
              </Link>
              <a
                href="mailto:bulkorders@buyoctopusperfume.in"
                className="inline-flex items-center justify-center rounded-lg border border-[#4A4137] hover:border-brand-light text-[#E8E6E1] hover:text-white text-xs font-semibold px-4 py-3.5 transition-colors"
              >
                Email Bulk Desk
              </a>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#35312D] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B5B0A8]">
            <p>© 2026 Octopus Perfumes India. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-4">
              <span>Support: <a href="mailto:support@buyoctopusperfume.in" className="text-brand-light hover:underline font-medium">support@buyoctopusperfume.in</a></span>
              <Link href="/sitemap.xml" className="hover:text-white transition-colors">
                Sitemap
              </Link>
              <Link href="/pages/contact" className="hover:text-white transition-colors">
                Contact &amp; Support
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
