"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "@/components/HoverLink";
import { usePathname } from "next/navigation";
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  X,
  ChevronDown,
  Heart,
  Sparkles,
  Truck,
} from "lucide-react";
import { useCartStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import LogoMenu, { type LogoMenuLink } from "@/components/motion/LogoMenu";
import { directoryBrands, FEATURED_ME_BRANDS, FEATURED_POPULAR_SLUGS, type NavBrandItem } from "@/lib/nav-brands";
import SearchModal from "@/components/SearchModal";
import ThemeToggle from "@/components/ThemeToggle";

import { useBlackFridayActive } from "@/lib/black-friday";

interface NavbarProps {
  topBrands?: NavBrandItem[];
  brandCount?: number;
}

type MegaKey =
  | "shop"
  | "brands"
  | "fragrance"
  | "middle-east"
  | "niche"
  | null;

const SHOP_COLLECTIONS = [
  { label: "All Perfumes (16,000+)", href: "/collections/all" },
  { label: "New Arrivals", href: "/collections/new-arrivals" },
  { label: "Bestsellers", href: "/collections/bestsellers" },
  { label: "Rasasi Hawas Discovery Set", href: "/rasasi-hawas-discovery-set" },
  { label: "French Avenue Eau De Brun", href: "/french-avenue-eau-de-brun" },
  { label: "The Rasasi Hawas Series", href: "/collections/rasasi-hawas-collection" },
  { label: "Trending Scents", href: "/collections/trending" },
  { label: "Octopus House Scents", href: "/harsh-beniwal/octopus/perfumes" },
  { label: "Gift Sets & Coffrets", href: "/collections/gift-sets" },
  { label: "Miniatures", href: "/collections/miniatures" },
  { label: "Discovery Kits", href: "/collections/discovery-sets" },
];

const SHOP_BY_GENDER = [
  { label: "Men's Perfumes", href: "/collections/men" },
  { label: "Women's Perfumes", href: "/collections/women" },
  { label: "Unisex Signatures", href: "/collections/unisex" },
];

const SHOP_BY_PRICE = [
  { label: "Under ₹999", href: "/collections/under-999" },
  { label: "₹1,000 – ₹1,999", href: "/collections/1000-to-1999" },
  { label: "₹2,000 – ₹2,999", href: "/collections/2000-to-2999" },
  { label: "₹3,000 – ₹4,999", href: "/collections/3000-to-4999" },
  { label: "₹5,000 – ₹9,999", href: "/collections/5000-to-9999" },
  { label: "Above ₹10,000", href: "/collections/above-10000" },
];

const FRAGRANCE_FAMILIES = [
  { label: "Woody", href: "/collections/woody" },
  { label: "Oud & Agarwood", href: "/collections/oud" },
  { label: "Amber", href: "/collections/amber" },
  { label: "Oriental", href: "/collections/oriental" },
  { label: "Floral", href: "/collections/floral" },
  { label: "Citrus", href: "/collections/citrus-fresh" },
  { label: "Fresh", href: "/collections/citrus-fresh" },
  { label: "Aquatic", href: "/collections/aquatic" },
  { label: "Aromatic", href: "/collections/aromatic" },
  { label: "Spicy", href: "/collections/spicy" },
  { label: "Gourmand", href: "/collections/gourmand" },
  { label: "Fruity", href: "/collections/fruity" },
  { label: "Musky", href: "/collections/musky" },
  { label: "Leather", href: "/collections/leather" },
];

const OCCASIONS_LIST = [
  { label: "Office & Work", href: "/collections/office" },
  { label: "Everyday Wear", href: "/collections/everyday" },
  { label: "Date Night", href: "/collections/date-night" },
  { label: "Weddings & Festive", href: "/collections/weddings" },
  { label: "Parties & Clubbing", href: "/collections/parties" },
  { label: "Special Occasions", href: "/collections/special-occasions" },
  { label: "Evening Wear", href: "/collections/evening" },
  { label: "Travel & Pocket", href: "/collections/travel" },
  { label: "Gifting", href: "/collections/gifting" },
];

const SEASONS_LIST = [
  { label: "Summer Perfumes", href: "/collections/summer" },
  { label: "Winter Perfumes", href: "/collections/winter" },
  { label: "Monsoon Fragrances", href: "/collections/monsoon" },
  { label: "Spring Blossoms", href: "/collections/spring" },
  { label: "All-Season Signatures", href: "/collections/all-season" },
];

const LOGO_LINKS: LogoMenuLink[] = [
  { label: "Track your order", href: "/track" },
  { label: "Offers", href: "/collections/deals" },
  { label: "Coupon code", href: "/octopus-perfume-coupon-code" },
  { label: "Perfume prices in India", href: "/perfume-prices-india" },
  { label: "Fragrance journal", href: "/journal" },
  { label: "Bulk orders", href: "/bulk-orders" },
  { label: "Contact and support", href: "/pages/contact" },
];

const DISCOVER_LINKS = [
  { label: "Fragrance Journal Hub", href: "/journal" },
  {
    label: "Rasasi Hawas Collection Guide",
    href: "/journal/rasasi-hawas-collection-complete-guide",
  },
  {
    label: "Concentration Guide (EDP vs EDT vs Extrait)",
    href: "/journal/edp-vs-edt-vs-extrait-concentration-explained",
  },
  {
    label: "Middle Eastern Extraits & Performance",
    href: "/journal/middle-eastern-extrait-and-edp-guide",
  },
  {
    label: "3-Bottle Signature Wardrobe Guide",
    href: "/journal/office-to-evening-signature-wardrobe",
  },
  {
    label: "Batch Code & Sealed Authenticity Guide",
    href: "/journal/how-to-verify-sealed-authentic-bottles",
  },
  { label: "Verified Markdowns & Bundle Offers", href: "/collections/deals" },
  { label: "Contact & Client Support", href: "/pages/contact" },
];

const subscribeClient = () => () => {};
function subscribeWishlist(cb: () => void) {
  window.addEventListener("octopus-wishlist-change", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("octopus-wishlist-change", cb);
    window.removeEventListener("storage", cb);
  };
}
function getWishlistSnapshot() {
  try {
    const raw = window.localStorage.getItem("octopus_wishlist");
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.length : 0;
  } catch {
    return 0;
  }
}

export default function Navbar({ topBrands = [], brandCount = topBrands.length }: NavbarProps) {
  const pathname = usePathname();
  const { totalItems, setIsOpen } = useCartStore();
  const { user } = useAuth();

  const mounted = useSyncExternalStore(subscribeClient, () => true, () => false);
  const wishlistCount = useSyncExternalStore(
    subscribeWishlist,
    getWishlistSnapshot,
    () => 0
  );

  const [prevPathname, setPrevPathname] = useState(pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeMega, setActiveMega] = useState<MegaKey>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<string | null>("shop");
  const isBlackFriday = useBlackFridayActive();

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setActiveMega(null);
    setMobileOpen(false);
  }

  const navWrapRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Popular highlighted houses first, followed by clean alphabetical catalog houses
  const brandBySlug = new Map(topBrands.map((b) => [b.slug, b]));
  const popularBrands = FEATURED_POPULAR_SLUGS.map((s) => brandBySlug.get(s)).filter(
    (b): b is NavBrandItem => Boolean(b)
  );
  const alphabeticalBrands = directoryBrands(topBrands);
  const meBrands = FEATURED_ME_BRANDS.map((s) => brandBySlug.get(s)).filter(
    (b): b is NavBrandItem => Boolean(b)
  );

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (mobileOpen && !dialog.open) dialog.showModal();
    else if (!mobileOpen && dialog.open) dialog.close();
  }, [mobileOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveMega(null);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (navWrapRef.current && !navWrapRef.current.contains(e.target as Node)) {
        setActiveMega(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const openMegaHover = (key: MegaKey) => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setActiveMega(key);
  };

  const scheduleCloseMega = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setActiveMega(null), 160);
  };

  const closeAllDesktop = () => setActiveMega(null);

  const isRouteActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const handleDrawerBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const panel = drawerRef.current?.firstElementChild;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    if (
      e.clientX > rect.right ||
      e.clientX < rect.left ||
      e.clientY > rect.bottom ||
      e.clientY < rect.top
    ) {
      setMobileOpen(false);
    }
  };

  const triggerClass = (isActive: boolean) =>
    `inline-flex items-center gap-1 py-2 text-[14px] xl:text-[15px] whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
      isActive
        ? "border-ink text-ink font-semibold"
        : "border-transparent font-medium text-body hover:text-ink"
    }`;

  return (
    <div ref={navWrapRef} onMouseLeave={scheduleCloseMega} className="contents">
      {/* Top Announcement Bar */}
      <div
        className={`${
          isBlackFriday
            ? "bf-shimmer-strip border-b border-brand/45"
            : "bg-night border-b border-[#2C2722]"
        } text-[#F7F4EE] text-xs sm:text-xs`}
      >
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-3 sm:gap-4">
          <p className="truncate font-medium flex items-center gap-2">
            {isBlackFriday && (
              <span className="bf-badge-glow inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#1F1B16] border text-xs font-bold text-brand-light shrink-0">
                Black Friday Edit
              </span>
            )}
            <span className="truncate">
              100% Authentic Sealed Fragrances · Free Express India Shipping
            </span>
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <p className="hidden md:flex items-center gap-2 shrink-0 text-[#D4CFC7]">
              <Sparkles size={12} className="text-brand-light" />
              <span>
                Complimentary Naseem Aqua 10ML Decant · Code:{" "}
                <strong className="text-white font-semibold">OCTOPUS5</strong>
              </span>
            </p>
            <Link
              href="/track"
              onClick={closeAllDesktop}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-white/10 hover:bg-white/20 border border-white/25 text-[#F7F4EE] hover:text-white font-semibold text-xs transition-colors shrink-0"
            >
              <Truck size={12} className="text-brand-light" />
              <span>Track Order</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-md border-b border-line">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 h-[66px] sm:h-[72px] flex items-center justify-between gap-2 xl:gap-3">
          {/* Left: Mobile Menu Trigger + Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-[6px] text-ink hover:bg-surface cursor-pointer"
            >
              <Menu size={21} />
            </button>

            <Link
              href="/"
              onClick={closeAllDesktop}
              className="flex flex-col leading-none group py-1"
            >
              <span className="font-display text-[22px] sm:text-[25px] font-semibold text-ink group-hover:text-brand-ink transition-colors">
                OCTOPUS
              </span>
              <span className="text-xs text-muted font-medium mt-0.5 hidden sm:block">
                Fine Fragrances
              </span>
            </Link>
            <LogoMenu links={LOGO_LINKS} />
          </div>

          {/* Center: Rich Desktop Mega Menu Triggers & Prominent Flagships */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center justify-center gap-4 xl:gap-6 min-w-0"
          >
            <div onMouseEnter={() => openMegaHover("shop")}>
              <button
                type="button"
                aria-expanded={activeMega === "shop"}
                aria-controls="mega-shop"
                onClick={() => setActiveMega((m) => (m === "shop" ? null : "shop"))}
                className={triggerClass(activeMega === "shop")}
              >
                Shop
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-150 ${
                    activeMega === "shop" ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <div onMouseEnter={() => openMegaHover("brands")}>
              <button
                type="button"
                aria-expanded={activeMega === "brands"}
                aria-controls="mega-brands"
                onClick={() => setActiveMega((m) => (m === "brands" ? null : "brands"))}
                className={triggerClass(activeMega === "brands" || isRouteActive("/brands"))}
              >
                Brands
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-150 ${
                    activeMega === "brands" ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <div onMouseEnter={() => openMegaHover("fragrance")}>
              <button
                type="button"
                aria-expanded={activeMega === "fragrance"}
                aria-controls="mega-fragrance"
                onClick={() => setActiveMega((m) => (m === "fragrance" ? null : "fragrance"))}
                className={triggerClass(activeMega === "fragrance")}
              >
                Notes
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-150 ${
                    activeMega === "fragrance" ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <Link
              href="/collections/designer-perfumes"
              onClick={closeAllDesktop}
              onMouseEnter={closeAllDesktop}
              aria-current={isRouteActive("/collections/designer-perfumes") ? "page" : undefined}
              className={triggerClass(isRouteActive("/collections/designer-perfumes"))}
            >
              Designer
            </Link>

            <div onMouseEnter={() => openMegaHover("middle-east")}>
              <button
                type="button"
                aria-expanded={activeMega === "middle-east"}
                aria-controls="mega-middle-east"
                onClick={() =>
                  setActiveMega((m) => (m === "middle-east" ? null : "middle-east"))
                }
                className={triggerClass(
                  activeMega === "middle-east" ||
                    isRouteActive("/collections/middle-eastern-perfumes")
                )}
              >
                Middle East
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-150 ${
                    activeMega === "middle-east" ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <div onMouseEnter={() => openMegaHover("niche")}>
              <button
                type="button"
                aria-expanded={activeMega === "niche"}
                aria-controls="mega-niche"
                onClick={() => setActiveMega((m) => (m === "niche" ? null : "niche"))}
                className={triggerClass(
                  activeMega === "niche" || isRouteActive("/collections/niche-perfumes")
                )}
              >
                Niche
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-150 ${
                    activeMega === "niche" ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search perfumes"
              className="search-unroll h-10 flex items-center gap-2 px-[11px] overflow-hidden rounded-full border border-line hover:border-line-strong text-ink cursor-pointer"
            >
              <Search size={17} strokeWidth={2.25} className="shrink-0" />
              <span className="text-[13px] text-muted whitespace-nowrap">Search 16,000+ scents</span>
            </button>

            <ThemeToggle />

            <Link
              href="/account?tab=favourites"
              aria-label="Wishlist"
              className="relative hidden sm:inline-flex items-center justify-center p-2 rounded-[6px] text-body hover:bg-surface hover:text-ink transition-colors"
            >
              <Heart size={18} />
              {mounted && wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-brand-ink text-white text-xs font-bold flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              aria-label={user ? "My account" : "Sign in"}
              className="inline-flex items-center gap-1 p-2 rounded-[6px] text-body hover:bg-surface hover:text-ink transition-colors whitespace-nowrap"
            >
              <User size={18} />
              <span className="hidden xl:inline text-xs font-medium">
                {user ? "Account" : "Sign in"}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              aria-label={`Open bag, ${mounted ? totalItems() : 0} items`}
              data-cart-target
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-night hover:bg-brand-ink text-white text-[13px] font-semibold transition-colors cursor-pointer shrink-0"
            >
              <ShoppingBag size={15} />
              <span className="tabular-nums">{mounted ? totalItems() : 0}</span>
            </button>
          </div>
        </div>

        {/* MEGA PANEL 1: SHOP ALL / GENDER / PRICE */}
        {activeMega === "shop" && (
          <div
            id="mega-shop"
            onMouseEnter={() => openMegaHover("shop")}
            className="hidden lg:block absolute left-0 right-0 top-full bg-canvas border-b border-line shadow-[var(--shadow-mega)] z-40"
          >
            <div className="max-w-[1440px] mx-auto px-8 py-8 grid grid-cols-12 gap-8">
              <div className="col-span-3">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Shop Collections
                </p>
                <ul className="space-y-2">
                  {SHOP_COLLECTIONS.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={closeAllDesktop}
                        className="text-sm text-body hover:text-ink hover:underline underline-offset-4 block"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="col-span-3 space-y-6">
                <div>
                  <p className="text-xs font-semibold text-brand-ink mb-3">
                    Shop by Gender
                  </p>
                  <ul className="space-y-2">
                    {SHOP_BY_GENDER.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={closeAllDesktop}
                          className="text-sm font-medium text-ink hover:text-brand-ink block"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="text-xs font-semibold text-brand-ink mb-3">
                    By Bottle Size
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "30ml", href: "/collections/size-30ml" },
                      { label: "50ml", href: "/collections/size-50ml" },
                      { label: "75ml", href: "/collections/size-75ml" },
                      { label: "100ml", href: "/collections/size-100ml" },
                    ].map((s) => (
                      <Link
                        key={s.href}
                        href={s.href}
                        onClick={closeAllDesktop}
                        className="px-3 py-1 rounded-[4px] bg-surface border border-line hover:border-ink text-xs font-semibold text-ink"
                      >
                        {s.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <div className="col-span-3">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Shop by Price (INR)
                </p>
                <ul className="space-y-2">
                  {SHOP_BY_PRICE.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={closeAllDesktop}
                        className="text-sm text-body hover:text-ink hover:underline underline-offset-4 block"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/products/ahmed-al-maghribi-dor-the-oud-eau-de-parfum"
                onClick={closeAllDesktop}
                className="col-span-3 group flex items-end gap-4 rounded-[16px] bg-brand-deep text-white p-5 overflow-hidden"
              >
                <img
                  src="/images/nav/dor-the-oud.webp"
                  alt=""
                  width={75}
                  height={160}
                  loading="lazy"
                  className="h-36 w-auto shrink-0 transition-transform duration-300 group-hover:-translate-y-1.5 motion-reduce:transition-none"
                />
                <span>
                  <span className="block font-display text-xl font-semibold leading-tight">D&apos;or the Oud</span>
                  <span className="block text-sm text-white/85 mt-1">Saffron, leather and sandalwood from Ahmed Al Maghribi</span>
                </span>
              </Link>
            </div>
          </div>
        )}

        {/* MEGA PANEL 2: BRANDS A-Z */}
        {activeMega === "brands" && (
          <div
            id="mega-brands"
            onMouseEnter={() => openMegaHover("brands")}
            className="hidden lg:block absolute left-0 right-0 top-full bg-canvas border-b border-line shadow-[var(--shadow-mega)] z-40"
          >
            <div className="max-w-[1440px] mx-auto px-8 py-8 grid grid-cols-12 gap-8">
              <div className="col-span-5">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Popular &amp; Most Searched Houses
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
                  {popularBrands.map((b) => (
                    <Link
                      key={b.slug}
                      href={`/brands/${b.slug}`}
                      onClick={closeAllDesktop}
                      className="text-[13px] font-medium text-ink hover:text-brand-ink truncate"
                    >
                      {b.name}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="col-span-4">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Alphabetical House Directory
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 max-h-56 overflow-y-auto pr-2">
                  {alphabeticalBrands.map((b) => (
                    <Link
                      key={b.slug}
                      href={`/brands/${b.slug}`}
                      onClick={closeAllDesktop}
                      className="text-xs text-muted hover:text-ink hover:underline truncate"
                    >
                      {b.name} ({b.count})
                    </Link>
                  ))}
                </div>
              </div>

              <div className="col-span-3 bg-surface border border-line rounded-[10px] p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-brand-ink">
                    Complete Index
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-ink mt-1">
                    {brandCount} houses, A to Z
                  </h3>
                  <p className="text-xs text-muted mt-2 leading-relaxed">
                    Browse every stocked designer, UAE, niche, and signature collaboration house with jump filters.
                  </p>
                </div>
                <Link
                  href="/brands"
                  onClick={closeAllDesktop}
                  className="mt-4 btn-luxury-primary py-2.5 text-xs w-full"
                >
                  View All Brands A–Z
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* MEGA PANEL 3: FRAGRANCE FAMILIES, OCCASIONS & SEASONS */}
        {activeMega === "fragrance" && (
          <div
            id="mega-fragrance"
            onMouseEnter={() => openMegaHover("fragrance")}
            className="hidden lg:block absolute left-0 right-0 top-full bg-canvas border-b border-line shadow-[var(--shadow-mega)] z-40"
          >
            <div className="max-w-[1440px] mx-auto px-8 py-8 grid grid-cols-12 gap-8">
              <div className="col-span-5">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Shop by Fragrance Family
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
                  {FRAGRANCE_FAMILIES.map((fam) => (
                    <Link
                      key={fam.label}
                      href={fam.href}
                      onClick={closeAllDesktop}
                      className="text-[13px] text-body hover:text-ink hover:underline underline-offset-4"
                    >
                      {fam.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="col-span-4">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Shop by Occasion
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {OCCASIONS_LIST.map((occ) => (
                    <Link
                      key={occ.href}
                      href={occ.href}
                      onClick={closeAllDesktop}
                      className="text-[13px] text-body hover:text-ink hover:underline underline-offset-4"
                    >
                      {occ.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="col-span-3">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Shop by Season
                </p>
                <ul className="space-y-2">
                  {SEASONS_LIST.map((sea) => (
                    <li key={sea.href}>
                      <Link
                        href={sea.href}
                        onClick={closeAllDesktop}
                        className="text-[13px] font-medium text-ink hover:text-brand-ink block"
                      >
                        {sea.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* MEGA PANEL 4: MIDDLE EASTERN PERFUMES */}
        {activeMega === "middle-east" && (
          <div
            id="mega-middle-east"
            onMouseEnter={() => openMegaHover("middle-east")}
            className="hidden lg:block absolute left-0 right-0 top-full bg-canvas border-b border-line shadow-[var(--shadow-mega)] z-40"
          >
            <div className="max-w-[1440px] mx-auto px-8 py-8 grid grid-cols-12 gap-8">
              <div className="col-span-5">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Premier Gulf &amp; Arabian Houses
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {meBrands.map((b) => (
                    <Link
                      key={b.slug}
                      href={`/brands/${b.slug}`}
                      onClick={closeAllDesktop}
                      className="text-[13px] font-medium text-ink hover:text-brand-ink"
                    >
                      {b.name} ({b.count})
                    </Link>
                  ))}
                </div>
              </div>

              <div className="col-span-4">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Curated Arabian Collections
                </p>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <Link
                      href="/collections/middle-eastern-perfumes"
                      onClick={closeAllDesktop}
                      className="font-semibold text-ink hover:text-brand-ink"
                    >
                      All Middle Eastern Perfumes
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/collections/oud"
                      onClick={closeAllDesktop}
                      className="text-muted hover:text-ink"
                    >
                      Oud, Saffron &amp; Agarwood
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/collections/long-lasting"
                      onClick={closeAllDesktop}
                      className="text-muted hover:text-ink"
                    >
                      High-Oil EDPs &amp; Extraits
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/collections/2000-to-2999"
                      onClick={closeAllDesktop}
                      className="text-muted hover:text-ink"
                    >
                      Best Gulf Gems ₹2,000 – ₹2,999
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="col-span-3 bg-surface border border-line rounded-[10px] p-5 flex items-center gap-4">
                <img
                  src="/images/nav/asad-polar.webp"
                  alt=""
                  className="w-16 h-20 object-contain shrink-0"
                />
                <div>
                  <span className="text-xs font-semibold text-brand-ink">
                    High Projection
                  </span>
                  <p className="font-display text-lg font-semibold text-ink mt-0.5">
                    Built for Heat &amp; Night
                  </p>
                  <Link
                    href="/journal/middle-eastern-extrait-and-edp-guide"
                    onClick={closeAllDesktop}
                    className="text-xs font-semibold text-brand-ink hover:text-ink mt-2 inline-block underline"
                  >
                    Read Gulf Guide
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MEGA PANEL 5: NICHE & LUXURY */}
        {activeMega === "niche" && (
          <div
            id="mega-niche"
            onMouseEnter={() => openMegaHover("niche")}
            className="hidden lg:block absolute left-0 right-0 top-full bg-canvas border-b border-line shadow-[var(--shadow-mega)] z-40"
          >
            <div className="max-w-[1440px] mx-auto px-8 py-8 grid grid-cols-12 gap-8">
              <div className="col-span-4 space-y-2.5">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Haute Parfumerie &amp; Designer Tiers
                </p>
                {[
                  { label: "All Niche Perfumes", href: "/collections/niche-perfumes" },
                  { label: "Designer Classics", href: "/collections/designer-perfumes" },
                  { label: "Extrait de Parfum & Pure Parfum", href: "/collections/extrait-de-parfum" },
                  { label: "Luxury Collector Vault ₹10,000+", href: "/collections/above-10000" },
                  { label: "Official Discovery Kits", href: "/collections/discovery-sets" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeAllDesktop}
                    className="block text-sm text-ink hover:text-brand-ink font-medium"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="col-span-5">
                <p className="text-xs font-semibold text-brand-ink mb-3">
                  Iconic Houses
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    "creed",
                    "parfums-de-marly",
                    "xerjoff",
                    "memo-paris",
                    "mancera",
                    "initio",
                    "nishane",
                    "christian-dior",
                    "tom-ford",
                    "guerlain",
                  ]
                    .map((s) => brandBySlug.get(s))
                    .filter((b): b is NavBrandItem => Boolean(b))
                    .map((b) => (
                      <Link
                        key={b.slug}
                        href={`/brands/${b.slug}`}
                        onClick={closeAllDesktop}
                        className="text-[13px] text-body hover:text-ink hover:underline"
                      >
                        {b.name}
                      </Link>
                    ))}
                </div>
              </div>

              <div className="col-span-3 bg-surface border border-line rounded-[10px] p-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-semibold text-brand-ink">
                    Batch Code Promise
                  </span>
                  <h3 className="font-display text-xl font-semibold text-ink mt-1">
                    Sealed Authenticity
                  </h3>
                  <p className="text-xs text-muted mt-1.5 leading-relaxed">
                    Every niche &amp; designer edition ships sealed with verified batch traceability.
                  </p>
                </div>
                <Link
                  href="/collections/luxury-perfumes"
                  onClick={closeAllDesktop}
                  className="mt-4 btn-luxury-secondary py-2 text-xs text-center"
                >
                  Open Luxury Vault
                </Link>
              </div>
            </div>
          </div>
        )}

      </header>

      {/* Independent Mobile Navigation Drawer (<dialog> modal) */}
      <dialog
        ref={drawerRef}
        closedby="any"
        data-side="left"
        onCancel={(e) => {
          e.preventDefault();
          setMobileOpen(false);
        }}
        onClick={handleDrawerBackdropClick}
        aria-label="Mobile menu"
        className="fc-drawer"
      >
        <div className="fc-drawer-panel w-[min(90vw,390px)] h-full bg-canvas flex flex-col border-r border-line shadow-2xl">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between bg-night text-white">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="font-display text-xl font-semibold"
            >
              OCTOPUS
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="p-2 rounded-full hover:bg-white/10 text-white cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
            {/* Search Quick Bar */}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setSearchOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-[6px] bg-surface border border-line text-xs font-medium text-muted cursor-pointer"
            >
              <Search size={15} />
              <span>Search 16,000+ scents, notes, brands...</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5 pb-3 border-b border-line">
              {[
                { label: "Middle Eastern", href: "/collections/middle-eastern-perfumes", image: "/images/nav/dor-the-oud.webp", tone: "bg-brand-deep" },
                { label: "Designer", href: "/collections/designer-perfumes", image: "/images/hero-bottles/dior-sauvage-elixir.webp", tone: "bg-[#10284f]" },
              ].map((c) => (
                <Link
                  key={c.href}
                  href={c.href}
                  onClick={() => setMobileOpen(false)}
                  className={`${c.tone} h-24 p-3 rounded-[14px] text-white flex items-end justify-between overflow-hidden`}
                >
                  <span className="text-sm font-semibold">{c.label}</span>
                  <img src={c.image} alt="" loading="lazy" className="h-20 w-auto" />
                </Link>
              ))}
            </div>

            {/* Track Order Direct Mobile Card */}
            <Link
              href="/track"
              onClick={() => setMobileOpen(false)}
              className="p-3 rounded-[8px] bg-night text-brand-light border border-brand/40 flex items-center justify-between text-xs font-bold shadow-xs"
            >
              <span className="flex items-center gap-2">
                <Truck size={16} className="text-brand-light" />
                <span>Track Your Order</span>
              </span>
              <span className="text-xs text-white/80 font-normal">Live Status</span>
            </Link>

            {/* Direct Core Destinations */}
            <div className="grid grid-cols-3 gap-2 pb-3 border-b border-line text-center">
              <Link
                href="/collections/all"
                onClick={() => setMobileOpen(false)}
                className="px-2 py-2 rounded-[6px] bg-surface text-xs font-semibold text-ink"
              >
                Shop All
              </Link>
              <Link
                href="/collections/bestsellers"
                onClick={() => setMobileOpen(false)}
                className="px-2 py-2 rounded-[6px] bg-surface text-xs font-semibold text-ink"
              >
                Bestsellers
              </Link>
              <Link
                href="/collections/new-arrivals"
                onClick={() => setMobileOpen(false)}
                className="px-2 py-2 rounded-[6px] bg-surface text-xs font-semibold text-ink"
              >
                New Drops
              </Link>
            </div>

            {/* Expandable Accordion Groups */}
            {[
              { id: "shop", label: "Collections & Genders", links: [...SHOP_BY_GENDER, ...SHOP_COLLECTIONS] },
              { id: "brands", label: "Brands A–Z & Middle East", links: popularBrands.map((b) => ({ label: b.name, href: `/brands/${b.slug}` })) },
              { id: "families", label: "Fragrance Families", links: FRAGRANCE_FAMILIES },
              { id: "occasions", label: "Occasions & Seasons", links: [...OCCASIONS_LIST, ...SEASONS_LIST] },
              { id: "price", label: "Shop by Price Band", links: SHOP_BY_PRICE },
              { id: "discover", label: "Guides, Journal & Offers", links: DISCOVER_LINKS },
            ].map((group) => {
              const expanded = mobileSection === group.id;
              return (
                <div key={group.id} className="border-b border-line pb-1.5">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`mob-sec-${group.id}`}
                    onClick={() => setMobileSection(expanded ? null : group.id)}
                    className="w-full py-2.5 flex items-center justify-between text-left text-sm font-semibold text-ink cursor-pointer"
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      size={16}
                      className={`text-muted transition-transform ${
                        expanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {expanded && (
                    <ul id={`mob-sec-${group.id}`} className="grid grid-cols-1 gap-1 pb-2.5 pl-2">
                      {group.links.map((item) => (
                        <li key={item.href + item.label}>
                          <Link
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className="block py-1 text-[13px] text-muted hover:text-ink"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}

            <div className="pt-2 grid grid-cols-3 gap-2 text-center text-xs font-medium text-ink">
              <Link
                href="/account"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-[6px] border border-line"
              >
                Account
              </Link>
              <Link
                href="/account?tab=favourites"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-[6px] border border-line"
              >
                Wishlist ({mounted ? wishlistCount : 0})
              </Link>
              <Link
                href="/cart"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-[6px] border border-line"
              >
                Cart ({mounted ? totalItems() : 0})
              </Link>
            </div>

            <div className="pt-3 pb-1 text-center text-xs text-muted border-t border-line">
              Support: <a href="mailto:support@buyoctopusperfume.in" className="font-semibold text-brand-ink hover:underline">support@buyoctopusperfume.in</a>
            </div>
          </div>
        </div>
      </dialog>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
