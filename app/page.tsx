import type { Metadata } from "next";
import Link from "@/components/HoverLink";
import { ChevronDown } from "@/components/icons";
import {
  getAllPerfumeSummaries,
  getBrandSummaries,
  filterProducts,
  sortProducts,
  toGridSummary,
} from "@/lib/catalog";
import type { ProductSummary } from "@/lib/catalog-types";
import { EDITORIAL_ARTICLES } from "@/lib/editorial";
import { pickDial, pickHeroStops, pickPullBack } from "@/lib/hero-bottles";
import { STORE_FAQ } from "@/lib/store-faq";
import HomeHero from "@/components/HomeHero";
import NewsletterForm from "@/components/NewsletterForm";
import ProductCarousel from "@/components/ProductCarousel";
import SunDial from "@/components/SunDial";
import GlideTabs from "@/components/motion/GlideTabs";
import LinkPreview from "@/components/motion/LinkPreview";
import Rise from "@/components/motion/Rise";
import PullBack from "@/components/motion/PullBack";

const TITLE = "Buy Original Perfumes Online in India | Octopus Perfumes";
const DESCRIPTION =
  "Shop 16,000+ original, factory-sealed perfumes in India: Dior, Creed, Tom Ford, Lattafa, Rasasi, Afnan and more. Free express delivery on prepaid orders.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "https://buyoctopusperfume.in" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "https://buyoctopusperfume.in", type: "website" },
};

const SHELF_SIZE = 10;
const H2 = "font-display text-[clamp(1.9rem,3.6vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink";
const WRAP = "max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8";

const FAMILIES = [
  { name: "Amber and oud", desc: "Saffron, resin, dark woods", href: "/collections/amber-oud" },
  { name: "Woody and vetiver", desc: "Cedar, sandalwood, moss", href: "/collections/woody" },
  { name: "Citrus and fresh", desc: "Bergamot, blood orange, mint", href: "/collections/citrus-fresh" },
  { name: "Floral", desc: "Rose, jasmine, orange blossom", href: "/collections/floral" },
  { name: "Gourmand and vanilla", desc: "Tonka, caramel, pistachio", href: "/collections/gourmand" },
  { name: "Leather and smoke", desc: "Suede, birch, bold spice", href: "/collections/leather" },
];
const OCCASIONS = [
  { name: "Office and daily wear", href: "/collections/office" },
  { name: "Date night", href: "/collections/date-night" },
  { name: "Parties", href: "/collections/party-clubbing" },
  { name: "Weddings and festivals", href: "/collections/wedding-festive" },
  { name: "Summer heat", href: "/collections/summer" },
  { name: "Winter and monsoon", href: "/collections/winter" },
];

function FinderRow({ href, name, desc, count }: { href: string; name: string; desc?: string; count?: number }) {
  return (
    <li>
      <Link href={href} className="group flex items-baseline gap-4 py-4 border-b border-line">
        <span className="font-display text-xl sm:text-2xl font-medium tracking-[-0.015em] text-ink group-hover:text-brand-ink group-hover:translate-x-1.5 transition-[color,translate] duration-200 motion-reduce:transition-none">
          {name}
        </span>
        {desc && <span className="hidden sm:inline text-sm text-muted">{desc}</span>}
        {count !== undefined && <span className="ml-auto text-sm text-muted tabular-nums">{count.toLocaleString("en-IN")}</span>}
      </Link>
    </li>
  );
}

/** Title sticks beside its list while the list scrolls past. */
function StickySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-10 gap-y-2">
      <h3 className="sticky top-[66px] sm:top-[72px] lg:top-28 z-10 self-start bg-canvas py-3 lg:py-0 font-display text-[clamp(1.6rem,3vw,2.5rem)] font-semibold tracking-[-0.03em] leading-[1.05] text-ink">
        {title}
      </h3>
      <ul>{children}</ul>
    </div>
  );
}

export default function HomePage() {
  const allPerfumes = getAllPerfumeSummaries();
  const allBrands = getBrandSummaries();

  const shelf = (pool: ProductSummary[], sort: Parameters<typeof sortProducts>[1] = "featured") =>
    sortProducts(pool, sort).slice(0, SHELF_SIZE).map(toGridSummary);
  const tier = (t: ProductSummary["brandTier"]) => filterProducts(allPerfumes, { tiers: [t], inStockOnly: true });
  // The house range has its own page; these shelves are for everything else
  const inStock = allPerfumes.filter((p) => p.available && p.brandTier !== "in-house");

  const shelves = [
    { id: "bestsellers", label: "Bestsellers", href: "/collections/bestsellers", linkLabel: "All bestsellers", products: shelf(inStock.filter((p) => p.isBestseller)) },
    { id: "middle-eastern", label: "Middle Eastern", href: "/collections/middle-eastern-perfumes", linkLabel: "All Middle Eastern perfumes", products: shelf(tier("middle-eastern")) },
    { id: "designer", label: "Designer", href: "/collections/designer-perfumes", linkLabel: "All designer perfumes", products: shelf(tier("designer")) },
    { id: "niche", label: "Niche", href: "/collections/niche-perfumes", linkLabel: "All niche perfumes", products: shelf(tier("niche")) },
    { id: "new", label: "New arrivals", href: "/collections/new-arrivals", linkLabel: "All new arrivals", products: shelf(inStock, "newest") },
    { id: "offers", label: "Offers", href: "/collections/deals", linkLabel: "All offers", products: shelf(inStock.filter((p) => p.discountPct >= 35 && !p.isBestseller), "discount") },
  ];

  // Real dynamic counts for category, budget, and size cards
  const menCount = filterProducts(allPerfumes, { genders: ["Men", "Unisex"] }).length;
  const womenCount = filterProducts(allPerfumes, { genders: ["Women", "Unisex"] }).length;
  const unisexCount = filterProducts(allPerfumes, { genders: ["Unisex"] }).length;
  const meCount = filterProducts(allPerfumes, { tiers: ["middle-eastern"] }).length;
  const designerCount = filterProducts(allPerfumes, { tiers: ["designer"] }).length;
  const nicheCount = filterProducts(allPerfumes, { tiers: ["niche"] }).length;
  const miniCount = filterProducts(allPerfumes, { miniaturesOnly: true }).length;
  const giftCount = filterProducts(allPerfumes, { giftSetsOnly: true }).length;

  const budgetTiers = [
    {
      label: "Under ₹1,500",
      subtitle: "Miniatures, vials & signature EDPs",
      href: "/collections/under-1500",
      count: filterProducts(allPerfumes, { maxPrice: 1500 }).length,
    },
    {
      label: "₹1,500 – ₹3,000",
      subtitle: "Lattafa, Armaf & French Avenue hits",
      href: "/collections/1500-to-3000",
      count: filterProducts(allPerfumes, { minPrice: 1500, maxPrice: 3000 }).length,
    },
    {
      label: "₹3,000 – ₹5,000",
      subtitle: "Everyday designer & Arabic icons",
      href: "/collections/3000-to-5000",
      count: filterProducts(allPerfumes, { minPrice: 3000, maxPrice: 5000 }).length,
    },
    {
      label: "₹5,000 – ₹9,000",
      subtitle: "Dior, YSL, Armani, Prada & Mancera",
      href: "/collections/5000-to-9000",
      count: filterProducts(allPerfumes, { minPrice: 5000, maxPrice: 9000 }).length,
    },
    {
      label: "₹9,000 & Above",
      subtitle: "Creed, Parfums de Marly, Xerjoff",
      href: "/collections/premium",
      count: filterProducts(allPerfumes, { minPrice: 9000 }).length,
    },
  ];

  const sizeTiers = [
    {
      label: "Discovery & Vials",
      detail: "1ml – 20ml",
      href: "/collections/miniatures",
      count: miniCount,
    },
    {
      label: "30ml Pocket",
      detail: "Travel friendly",
      href: "/collections/size-30ml",
      count: filterProducts(allPerfumes, { sizes: ["30ml"] }).length,
    },
    {
      label: "50ml Signature",
      detail: "Balanced daily",
      href: "/collections/size-50ml",
      count: filterProducts(allPerfumes, { sizes: ["50ml"] }).length,
    },
    {
      label: "75ml Collector",
      detail: "Niche standard",
      href: "/collections/size-75ml",
      count: filterProducts(allPerfumes, { sizes: ["75ml"] }).length,
    },
    {
      label: "100ml Full Size",
      detail: "Best per-ml value",
      href: "/collections/size-100ml",
      count: filterProducts(allPerfumes, { sizes: ["100ml"] }).length,
    },
  ];

  const categories = [
    { label: "Men", count: menCount, href: "/collections/men" },
    { label: "Women", count: womenCount, href: "/collections/women" },
    { label: "Unisex", count: unisexCount, href: "/collections/unisex" },
    { label: "Middle Eastern", count: meCount, href: "/collections/middle-eastern-perfumes" },
    { label: "Designer", count: designerCount, href: "/collections/designer-perfumes" },
    { label: "Niche", count: nicheCount, href: "/collections/niche-perfumes" },
    { label: "Miniatures", count: miniCount, href: "/collections/miniatures" },
    { label: "Gift sets", count: giftCount, href: "/collections/gift-sets" },
  ];

  const showcaseBrands = allBrands
    .filter((b) => b.name !== "Buy 1 Get 1 Free" && b.name !== "Perfume Network India")
    .slice(0, 24);

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: STORE_FAQ.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return (
    <div className="bg-canvas">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <HomeHero
        stops={pickHeroStops(allPerfumes)}
        productCount={`${Math.floor(allPerfumes.length / 1000)},000+`}
        brandCount={allBrands.length}
      />

      <nav aria-label="Shop by category" className={`${WRAP} py-6 sm:py-8`}>
        <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className="group block py-3 pr-3">
                <span className="block font-display text-lg font-semibold tracking-[-0.015em] text-ink group-hover:text-brand-ink transition-colors">
                  {c.label}
                </span>
                <span className="text-sm text-muted tabular-nums">{c.count.toLocaleString("en-IN")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section className={`${WRAP} pt-8 pb-14 sm:pt-12 sm:pb-20`}>
        <h2 className={`${H2} mb-6`}>
          <Rise>On the shelf now</Rise>
        </h2>
        <GlideTabs
          label="Perfume shelves"
          tabs={shelves
            .filter((s) => s.products.length > 0)
            .map(({ products, ...s }, i) => ({
              ...s,
              panel: <ProductCarousel bare title={s.label} products={products} priorityFirst={i === 0} />,
            }))}
        />
      </section>

      <section className="bg-surface">
        <div className={`${WRAP} py-14 sm:py-20`}>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
            <h2 className={H2}>
              <Rise>Start from a house you know</Rise>
            </h2>
            <Link href="/brands" className="text-[15px] font-semibold text-ink hover:text-brand-ink underline underline-offset-4 decoration-line-strong">
              All {allBrands.length} brands
            </Link>
          </div>
          <LinkPreview
            className="flex flex-wrap gap-x-7 gap-y-1 sm:gap-x-9"
            itemClassName="inline-flex items-baseline min-h-11 font-display text-[clamp(1.35rem,2.6vw,2.1rem)] font-medium tracking-[-0.025em] text-ink hover:text-brand-ink transition-colors"
            links={showcaseBrands.map((b) => ({ href: `/brands/${b.slug}`, label: b.name, meta: String(b.count), image: b.sampleImage }))}
          />
        </div>
      </section>

      <PullBack scenes={pickPullBack(allPerfumes)} count={meCount} href="/collections/middle-eastern-perfumes" />
      <SunDial bottles={pickDial(allPerfumes)} />

      <section id="find-yours" className={`${WRAP} py-16 sm:py-24 scroll-mt-20`}>
        <h2 className={`${H2} mb-10`}>
          <Rise>Find yours</Rise>
        </h2>
        <div className="space-y-16 sm:space-y-24">
          <StickySection title="By how it smells">
            {FAMILIES.map((f) => (
              <FinderRow key={f.href} {...f} />
            ))}
          </StickySection>
          <StickySection title="By budget">
            {budgetTiers.map((t) => (
              <FinderRow key={t.href} href={t.href} name={t.label} desc={t.subtitle} count={t.count} />
            ))}
          </StickySection>
          <StickySection title="By occasion">
            {OCCASIONS.map((o) => (
              <FinderRow key={o.href} {...o} />
            ))}
          </StickySection>
          <StickySection title="By bottle size">
            {sizeTiers.map((t) => (
              <FinderRow key={t.href} href={t.href} name={t.label} desc={t.detail} count={t.count} />
            ))}
          </StickySection>
        </div>
      </section>

      <section className="bg-surface">
        <div className={`${WRAP} py-14 sm:py-20`}>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
            <h2 className={H2}>
              <Rise>Read before you spray</Rise>
            </h2>
            <Link href="/journal" className="text-[15px] font-semibold text-ink hover:text-brand-ink underline underline-offset-4 decoration-line-strong">
              The whole journal
            </Link>
          </div>
          <LinkPreview
            className="grid md:grid-cols-2 gap-x-12"
            itemClassName="block py-4 border-b border-line text-[17px] font-medium leading-snug text-ink hover:text-brand-ink transition-colors"
            links={EDITORIAL_ARTICLES.map((post) => ({ href: `/journal/${post.slug}`, label: post.title, image: post.heroImage }))}
          />
        </div>
      </section>

      <section className={`${WRAP} py-14 sm:py-20 grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10`}>
        <h2 className={`${H2} lg:sticky lg:top-28 self-start`}>
          <Rise>Before you order</Rise>
        </h2>
        <div className="fc-accordion border-t border-line">
          {STORE_FAQ.map((faq, idx) => (
            <details key={faq.q} open={idx === 0} className="py-3">
              <summary className="flex items-center justify-between gap-4 min-h-11 text-[17px] font-semibold text-ink">
                <span>{faq.q}</span>
                <ChevronDown size={18} className="text-muted shrink-0" />
              </summary>
              <p className="pt-1 pb-3 text-[15px] text-body leading-relaxed max-w-[65ch]">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className={`${WRAP} pb-16`}>
        <NewsletterForm />
      </div>
    </div>
  );
}
