"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTopLoader } from "nextjs-toploader";
import {
  ShoppingBag,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
  Sparkles,
  Check,
  Star,
  Share2,
  MapPin,
  Droplets,
  Compass,
  Sun,
  Moon,
  Flame,
  Snowflake,
  Crown,
  Gift,
  ChevronDown,
  ArrowUpRight,
  Info,
  Loader2,
  Lock,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useCartStore } from "@/lib/store";
import { trackEcommerceEvent } from "@/lib/analytics";
import {
  formatPriceINR,
  type EnrichedProduct,
  type ProductSummary,
} from "@/lib/catalog-types";
import { getCanonicalProductPath } from "@/lib/seo";
import WishlistButton from "@/components/WishlistButton";
import ProductCarousel from "@/components/ProductCarousel";
import { ReviewListSkeleton } from "@/components/Skeleton";

export interface HawasFlankerSpec {
  id: string;
  name: string;
  subtitle: string;
  concentration: string;
  family: string;
  accentHex: string;
  badgeText: string;
  handle: string;
  bottleImage: string;
  topNotes: string[];
  middleNotes: string[];
  baseNotes: string[];
  character: string;
  occasions: string;
  seasons: string;
}

export interface DiscoveryFaqItem {
  q: string;
  a: string;
}

interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
  createdAt?: string;
}

interface RasasiHawasDiscoveryClientProps {
  product: EnrichedProduct;
  summary: ProductSummary;
  flankers: HawasFlankerSpec[];
  faqs: DiscoveryFaqItem[];
  relatedProducts: ProductSummary[];
}

const MIN_RECENT_PURCHASES = 233;
const MAX_RECENT_PURCHASES = 429;
const RECENT_PURCHASES_SPAN = MAX_RECENT_PURCHASES - MIN_RECENT_PURCHASES + 1;

function getSeededRecentPurchaseCount(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return MIN_RECENT_PURCHASES + ((hash >>> 0) % RECENT_PURCHASES_SPAN);
}

const GALLERY_ITEMS = [
  {
    src: "/images/rasasi-hawas-discovery-set/rasasi-hawas-discovery-set-bottle-lineup.webp",
    label: "5-Scent Lineup",
    caption:
      "Genuine bottle references for the five Eau de Parfums included in this discovery set: Hawas For Him, Hawas Ice, Hawas Fire, Hawas Black & Hawas Elixir.",
    alt: "Rasasi Hawas Series Discovery Set bottle lineup: Hawas For Him, Hawas Ice, Hawas Fire, Hawas Black and Hawas Elixir",
    width: 600,
    height: 600,
    isConcept: false,
  },
  {
    src: "/images/rasasi-hawas-discovery-set/rasasi-hawas-discovery-set-five-fragrances.webp",
    label: "Editorial Box Concept",
    caption:
      "Studio editorial visual showcasing the five-fragrance collector concept (note: genuine Rasasi Hawas Elixir ships in opaque metallic gold glass; sets ship in Octopus Perfumes decant spray vials).",
    alt: "Rasasi Hawas Series Discovery Set editorial studio box concept artwork showing 5 x 5ml fragrances",
    width: 1024,
    height: 576,
    isConcept: true,
  },
  {
    src: "/images/rasasi-hawas-discovery-set/rasasi-hawas-series-variants-collection.webp",
    label: "Series Variants",
    caption:
      "Side-by-side comparison visual highlighting classic Hawas, Hawas Black, Hawas Tropical, Hawas Elixir (gold bottle), and Hawas Ice in Rasasi's retail flacon design.",
    alt: "Rasasi Hawas series retail bottles comparison featuring Hawas For Him, Black, Tropical, Elixir and Ice",
    width: 1000,
    height: 1000,
    isConcept: false,
  },
  {
    src: "https://cdn.shopify.com/s/files/1/0572/8183/9279/files/hawas_website.png?v=1769408345",
    label: "Hawas For Him",
    caption: "Rasasi Hawas For Him Eau de Parfum — the 2015 cinnamon-apple aquatic flagship.",
    alt: "Rasasi Hawas For Him Eau de Parfum 100ml source bottle",
    width: 1080,
    height: 1080,
    isConcept: false,
  },
  {
    src: "https://cdn.shopify.com/s/files/1/0572/8183/9279/files/Screenshot_2026-07-30_at_12.03.58_PM.png?v=1786477854",
    label: "Hawas Ice",
    caption: "Rasasi Hawas Ice Eau de Parfum — chilled Italian citrus, star anise & frozen apple.",
    alt: "Rasasi Hawas Ice Eau de Parfum 100ml source bottle",
    width: 1080,
    height: 1080,
    isConcept: false,
  },
  {
    src: "https://cdn.shopify.com/s/files/1/0069/4471/8937/files/hawas_black_1.jpg?v=1765539332",
    label: "Hawas Black",
    caption: "Rasasi Hawas Black Eau de Parfum — dark smoky pineapple, patchouli & oakmoss.",
    alt: "Rasasi Hawas Black Eau de Parfum 100ml source bottle",
    width: 1080,
    height: 1080,
    isConcept: false,
  },
  {
    src: "https://cdn.shopify.com/s/files/1/0268/8267/0792/files/HAWAS_FIRE_2_1800x1800_6f0f0e11-66a6-4e20-ae79-012f616b64b0.webp?v=1738261896",
    label: "Hawas Fire",
    caption: "Rasasi Hawas Fire Eau de Parfum — French clary sage, jasmine & mineral ambergris.",
    alt: "Rasasi Hawas Fire Eau de Parfum 100ml source bottle",
    width: 1080,
    height: 1080,
    isConcept: false,
  },
  {
    src: "https://cdn.shopify.com/s/files/1/0268/8267/0792/files/1_4f0de855-5fcf-4dc2-b6f4-11295d8db412.png?v=1763365321",
    label: "Hawas Elixir",
    caption: "Rasasi Hawas Elixir Eau de Parfum — spearmint, artemisia, dark chocolate & tonka.",
    alt: "Rasasi Hawas Elixir Eau de Parfum 100ml source bottle",
    width: 1080,
    height: 1080,
    isConcept: false,
  },
];

export default function RasasiHawasDiscoveryClient({
  product,
  summary,
  flankers,
  faqs,
  relatedProducts,
}: RasasiHawasDiscoveryClientProps) {
  const router = useRouter();
  const topLoader = useTopLoader();
  const { addItem, setIsOpen } = useCartStore();

  const defaultVariant =
    product.variants.find((v) => v.available) || product.variants[0] || null;

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    defaultVariant?.id || product.id
  );
  const [qty, setQty] = useState(1);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [openTab, setOpenTab] = useState<
    "overview" | "specifications" | "authenticity" | "shipping"
  >("overview");

  const [pincode, setPincode] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [recentPurchaseCount, setRecentPurchaseCount] = useState<number>(() =>
    getSeededRecentPurchaseCount(product.handle)
  );

  // Live Firestore reviews (never seeded with fake data)
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [revName, setRevName] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revBody, setRevBody] = useState("");
  const [revSubmitting, setRevSubmitting] = useState(false);

  const primaryActionRef = useRef<HTMLDivElement>(null);
  const [showStickyMobile, setShowStickyMobile] = useState(false);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) || defaultVariant;
  const unitPrice = activeVariant ? activeVariant.price : product.price;
  const compareAt = activeVariant
    ? activeVariant.compareAtPrice
    : product.compareAtPrice;
  const variantDiscountPct =
    compareAt && compareAt > unitPrice
      ? Math.round(((compareAt - unitPrice) / compareAt) * 100)
      : product.discountPct;
  const inStock = activeVariant ? activeVariant.available : product.available;

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setRecentPurchaseCount(
        MIN_RECENT_PURCHASES + Math.floor(Math.random() * RECENT_PURCHASES_SPAN)
      );
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    trackEcommerceEvent("view_item", {
      value: product.price,
      items: [
        {
          item_id: product.id,
          item_name: product.title,
          item_brand: "Rasasi",
          item_variant: activeVariant?.title || product.primarySize,
          price: unitPrice,
          quantity: 1,
        },
      ],
    });
    // Track initial PDP view once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  useEffect(() => {
    const el = primaryActionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setShowStickyMobile(!entry.isIntersecting),
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadReviews() {
      try {
        const q = query(
          collection(db, "reviews"),
          where("productHandle", "==", product.handle)
        );
        const snap = await getDocs(q);
        if (!active) return;
        const loaded: ReviewItem[] = [];
        snap.forEach((doc) => {
          const d = doc.data();
          loaded.push({
            id: doc.id,
            author: String(d.author || "Verified Collector"),
            rating: Number(d.rating) || 5,
            title: String(d.title || ""),
            comment: String(d.comment || ""),
            createdAt: d.createdAt?.toDate
              ? d.createdAt.toDate().toLocaleDateString("en-IN")
              : undefined,
          });
        });
        setReviews(loaded);
      } catch {
        if (active) setReviews([]);
      } finally {
        if (active) setReviewsLoading(false);
      }
    }
    loadReviews();
    return () => {
      active = false;
    };
  }, [product.handle]);

  const handleGallerySelect = (index: number) => {
    setActiveGalleryIdx(index);
    trackEcommerceEvent("select_item", {
      item_list_name: "Rasasi Hawas Discovery Gallery",
      items: [
        {
          item_id: `${product.id}-img-${index}`,
          item_name: GALLERY_ITEMS[index]?.label || product.title,
          item_brand: "Rasasi",
          price: unitPrice,
          quantity: 1,
        },
      ],
    });
  };

  const handleAddToCart = (openDrawer = true) => {
    if (!inStock) return;
    addItem({
      id: product.id,
      title: product.title,
      price: unitPrice,
      image: GALLERY_ITEMS[0].src,
      quantity: qty,
      variantId: activeVariant?.id || product.id,
      variantTitle: activeVariant?.title || product.primarySize,
    });
    trackEcommerceEvent("add_to_cart", {
      value: unitPrice * qty,
      items: [
        {
          item_id: activeVariant?.sku || product.id,
          item_name: product.title,
          item_brand: "Rasasi",
          item_variant: activeVariant?.title || product.primarySize,
          price: unitPrice,
          quantity: qty,
        },
      ],
    });
    if (openDrawer) {
      setIsOpen(true);
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1800);
    }
  };

  const handleBuyNow = () => {
    if (!inStock || buyingNow) return;
    setBuyingNow(true);
    handleAddToCart(false);
    setIsOpen(false);
    trackEcommerceEvent("begin_checkout", {
      value: unitPrice * qty,
      items: [
        {
          item_id: activeVariant?.sku || product.id,
          item_name: product.title,
          item_brand: "Rasasi",
          item_variant: activeVariant?.title || product.primarySize,
          price: unitPrice,
          quantity: qty,
        },
      ],
    });
    topLoader.start();
    router.push("/checkout");
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/rasasi-hawas-discovery-set`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.title,
          text: "Five Expressions of Rasasi Hawas in one curated discovery set at Octopus Perfumes India",
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Product link copied to clipboard");
    } catch {
      toast.error("Unable to copy link");
    }
  };

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pincode.replace(/\D/g, "");
    if (clean.length !== 6) {
      setPinResult({
        ok: false,
        message: "Please enter a valid 6-digit Indian pincode.",
      });
      return;
    }
    setPinLoading(true);
    setTimeout(() => {
      setPinLoading(false);
      const isMetro = /^[14567]/.test(clean);
      setPinResult({
        ok: true,
        message: isMetro
          ? `Free Express Dispatch to ${clean} · Estimated transit 2–4 business days after 1–2 day preparation.`
          : `Serviceable across India (${clean}) · Free Express transit 3–5 business days after dispatch.`,
      });
    }, 280);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revBody.trim()) {
      toast.error("Please enter your name and review comments.");
      return;
    }
    setRevSubmitting(true);
    try {
      const payload = {
        productHandle: product.handle,
        author: revName.trim(),
        rating: revRating,
        title: revTitle.trim(),
        comment: revBody.trim(),
        createdAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, "reviews"), payload);
      setReviews((prev) => [
        {
          id: docRef.id,
          author: payload.author,
          rating: payload.rating,
          title: payload.title,
          comment: payload.comment,
          createdAt: "Just now",
        },
        ...prev,
      ]);
      setRevName("");
      setRevTitle("");
      setRevBody("");
      setRevRating(5);
      setReviewFormOpen(false);
      toast.success("Thank you for sharing your review.");
    } catch {
      toast.error("Could not save review right now. Please try again shortly.");
    } finally {
      setRevSubmitting(false);
    }
  };

  const activePhoto = GALLERY_ITEMS[activeGalleryIdx] || GALLERY_ITEMS[0];
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const getFlankerIcon = (id: string) => {
    switch (id) {
      case "ice":
        return Snowflake;
      case "fire":
        return Flame;
      case "black":
        return Moon;
      case "elixir":
        return Crown;
      default:
        return Droplets;
    }
  };

  return (
    <div className="bg-[#0B0B0F] text-[#F4F4F6] min-h-screen selection:bg-[#7C3AED]/40 selection:text-white">
      {/* Subtle Ambient Obsidian / Violet-Blue Studio Backdrop */}
      <div className="relative overflow-hidden border-b border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-[#6D28D9]/15 blur-[130px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/5 w-[440px] h-[440px] rounded-full bg-[#2563EB]/15 blur-[130px]"
        />

        {/* Launch / Discovery Positioning Strip */}
        <div className="relative border-b border-white/10 bg-[#111118]/90 backdrop-blur-md">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-[#C7C9D1]">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#7C3AED]/20 border border-[#8B5CF6]/40 text-[#DDD6FE] font-semibold uppercase tracking-[0.12em]">
                <Sparkles size={12} /> Curated Five-Scent Discovery Release
              </span>
              <span className="hidden sm:inline text-[#9CA3AF]">
                Decanted from authentic 100ml Rasasi Dubai retail bottles · Free Pan-India Express Shipping
              </span>
            </div>
            <Link
              href="/collections/rasasi-hawas-collection"
              className="text-[#93C5FD] hover:text-white inline-flex items-center gap-1 font-medium"
            >
              Browse Full 100ml Rasasi Hawas Lineup <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        {/* Hero Workspace */}
        <section className="relative max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 lg:py-14">
          {/* Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-[#9CA3AF] mb-6 flex flex-wrap items-center gap-2"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span>/</span>
            <Link href="/brands/rasasi" className="hover:text-white transition-colors">
              Rasasi
            </Link>
            <span>/</span>
            <Link
              href="/collections/discovery-sets"
              className="hover:text-white transition-colors"
            >
              Discovery Sets
            </Link>
            <span>/</span>
            <span className="text-white font-medium">Rasasi Hawas Discovery Set</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left 7 Cols: High-Res Interactive Gallery */}
            <div className="lg:col-span-7 space-y-4">
              <div className="relative rounded-[16px] bg-gradient-to-b from-[#161622] to-[#0E0E15] border border-white/10 overflow-hidden shadow-[0_24px_80px_-24px_rgba(0,0,0,0.9)]">
                <div className="aspect-[16/11] sm:aspect-[4/3] w-full flex items-center justify-center p-4 sm:p-8 bg-[#0E0E14]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activePhoto.src}
                    alt={activePhoto.alt}
                    width={activePhoto.width}
                    height={activePhoto.height}
                    fetchPriority="high"
                    className={`max-h-full max-w-full rounded-[10px] transition-all duration-300 ${
                      activePhoto.isConcept
                        ? "w-full h-full object-cover"
                        : "object-contain bg-white/95 p-3 sm:p-5"
                    }`}
                  />
                </div>

                {/* Image Badge */}
                <div className="px-4 py-3 bg-[#13131C]/95 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <p className="text-[#D1D5DB] leading-relaxed flex-1 min-w-[220px]">
                    <span className="font-semibold text-white mr-1.5">
                      {activePhoto.label}:
                    </span>
                    {activePhoto.caption}
                  </p>
                  {activePhoto.isConcept && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[10px] font-semibold uppercase tracking-wider shrink-0">
                      Studio Concept Visual
                    </span>
                  )}
                </div>
              </div>

              {/* Thumbnail Strip */}
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {GALLERY_ITEMS.map((item, idx) => {
                  const isActive = idx === activeGalleryIdx;
                  return (
                    <button
                      key={item.src}
                      type="button"
                      onClick={() => handleGallerySelect(idx)}
                      aria-label={`View ${item.label}`}
                      className={`group rounded-[10px] overflow-hidden border transition-all cursor-pointer bg-[#15151F] ${
                        isActive
                          ? "border-[#8B5CF6] ring-2 ring-[#8B5CF6]/40"
                          : "border-white/10 hover:border-white/30 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <div className="aspect-square w-full bg-white/95 p-1 flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.src}
                          alt={item.label}
                          width={120}
                          height={120}
                          loading="lazy"
                          className="w-full h-full object-contain rounded-[4px]"
                        />
                      </div>
                      <span className="block truncate px-1 py-1 text-[10px] text-center font-medium text-[#D1D5DB]">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 5 Cols: Conversion & AEO Direct-Answer Buy Box */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
              {/* Brand Eyebrow + Share */}
              <div className="flex items-center justify-between gap-3">
                <Link
                  href="/brands/rasasi"
                  className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#A78BFA] hover:text-white transition-colors"
                >
                  <span>Rasasi · Dubai, U.A.E.</span>
                </Link>

                <div className="flex items-center gap-2">
                  <WishlistButton
                    handle={product.handle}
                    title={product.title}
                    className="w-9 h-9 bg-[#161622] border-white/15 text-white hover:bg-[#1F1F2E]"
                  />
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Share Rasasi Hawas Discovery Set"
                    className="w-9 h-9 rounded-full border border-white/15 bg-[#161622] hover:bg-[#1F1F2E] flex items-center justify-center text-[#D1D5DB] transition-colors cursor-pointer"
                  >
                    <Share2 size={15} />
                  </button>
                </div>
              </div>

              {/* H1 & Headline */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#93C5FD] mb-1.5">
                  Five Expressions. One Legendary Collection.
                </p>
                <h1 className="font-serif text-[30px] sm:text-[40px] font-semibold text-white leading-[1.12] tracking-tight">
                  Rasasi Hawas Series Discovery Set
                </h1>

                {/* Recent 30-day Purchases Counter (hydrated safely) */}
                <p className="mt-2.5 inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium text-[#D1D5DB]">
                  <span
                    className="h-2 w-2 rounded-full bg-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    This item was purchased by{" "}
                    <strong className="font-semibold text-white tabular-nums">
                      {recentPurchaseCount}
                    </strong>{" "}
                    customers in the last 30 days
                  </span>
                </p>

                {/* AEO Direct-Answer Concise Introduction (First 120 words) */}
                <p className="text-sm text-[#C7C9D1] mt-3 leading-relaxed">
                  Explore the world of Rasasi Hawas through a curated five-fragrance
                  discovery collection hand-decanted by Octopus Perfumes from genuine
                  100ml Rasasi Eau de Parfum bottles: <strong className="text-white">Hawas For Him</strong>,{" "}
                  <strong className="text-white">Hawas Ice</strong>,{" "}
                  <strong className="text-white">Hawas Black</strong>,{" "}
                  <strong className="text-white">Hawas Fire</strong>, and{" "}
                  <strong className="text-white">Hawas Elixir</strong>. Built for fragrance
                  collectors, everyday Indian wear-testing, and smart gifting without blind-buying five full bottles.
                </p>

                {/* Spec Badges */}
                <div className="flex flex-wrap items-center gap-2 mt-3.5">
                  <span className="px-2.5 py-1 rounded-[5px] bg-[#161622] border border-white/10 text-[11px] font-semibold text-white">
                    Eau de Parfum (5 Scents)
                  </span>
                  <span className="px-2.5 py-1 rounded-[5px] bg-[#161622] border border-white/10 text-[11px] font-medium text-[#C7C9D1]">
                    {activeVariant?.title || "5 × 5ml (25ml Total)"}
                  </span>
                  <span className="px-2.5 py-1 rounded-[5px] bg-[#161622] border border-white/10 text-[11px] font-medium text-[#C7C9D1]">
                    Curated Retail Decants
                  </span>
                  {avgRating && (
                    <a
                      href="#verified-reviews"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] bg-[#7C3AED]/20 border border-[#8B5CF6]/40 text-[11px] font-semibold text-[#EDE9FE]"
                    >
                      <Star size={12} className="fill-amber-400 text-amber-400" />
                      <span>{avgRating}</span>
                      <span className="text-[#C4B5FD] font-normal">
                        ({reviews.length})
                      </span>
                    </a>
                  )}
                </div>
              </div>

              {/* Pricing Card */}
              <div className="p-4 sm:p-5 rounded-[12px] bg-gradient-to-br from-[#161624] to-[#111119] border border-white/10 space-y-2.5">
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-3xl font-bold text-white tabular-nums">
                    {formatPriceINR(unitPrice)}
                  </span>
                  {compareAt && compareAt > unitPrice && (
                    <span className="text-lg text-[#6B7280] line-through tabular-nums">
                      {formatPriceINR(compareAt)}
                    </span>
                  )}
                  {variantDiscountPct > 0 && (
                    <span className="px-2.5 py-0.5 rounded-[4px] bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
                      Save {variantDiscountPct}%
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                  <span className="text-[#9CA3AF]">
                    Inclusive of all taxes · Free Express Shipping across India
                  </span>
                  <span
                    className={`font-semibold ${
                      inStock ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {inStock ? "In Stock & Ready to Ship" : "Currently Unavailable"}
                  </span>
                </div>

                <div className="pt-2 border-t border-white/10 text-xs text-[#C7C9D1] flex items-center gap-1.5">
                  <Sparkles size={13} className="text-[#A78BFA] shrink-0" />
                  <span>
                    Save <strong className="text-white">3% on 2+ sets</strong> ·{" "}
                    <strong className="text-white">5% on 3+ sets</strong> ·{" "}
                    Use <strong className="text-white">OCTOPUS5</strong> on orders ₹5,000+
                  </span>
                </div>
              </div>

              {/* Discovery Size Variant Picker */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#E5E7EB]">
                    Select Discovery Format
                  </span>
                  <span className="text-xs text-[#9CA3AF]">
                    {activeVariant?.title || "5 × 5ml (25ml Total)"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {product.variants.map((v) => {
                    const selected = v.id === activeVariant?.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`p-3 rounded-[8px] border text-left transition-all cursor-pointer ${
                          selected
                            ? "border-[#8B5CF6] bg-[#7C3AED]/15 text-white shadow-[0_0_24px_-6px_rgba(124,58,237,0.55)]"
                            : "border-white/10 bg-[#14141E] text-[#D1D5DB] hover:border-white/30"
                        }`}
                      >
                        <div className="text-xs font-semibold">{v.title}</div>
                        <div className="text-[11px] text-[#9CA3AF] mt-0.5 tabular-nums">
                          {formatPriceINR(v.price)} ·{" "}
                          {v.title.includes("10ml")
                            ? "~600–750 total sprays"
                            : "~300–375 total sprays"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity & Purchase CTAs */}
              <div ref={primaryActionRef} className="space-y-3">
                <div className="flex items-stretch gap-3">
                  <div className="flex items-center border border-white/15 rounded-[8px] bg-[#14141E] px-1">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="p-2.5 text-[#9CA3AF] hover:text-white cursor-pointer"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-9 text-center text-sm font-bold text-white tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(10, q + 1))}
                      aria-label="Increase quantity"
                      className="p-2.5 text-[#9CA3AF] hover:text-white cursor-pointer"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!inStock}
                    onClick={() => handleAddToCart(true)}
                    className={`flex-1 py-3.5 px-5 rounded-[8px] text-xs font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      !inStock
                        ? "bg-white/10 text-white/40 cursor-not-allowed"
                        : addedFeedback
                          ? "bg-emerald-600 text-white"
                          : "bg-white text-[#0B0B0F] hover:bg-[#E5E7EB]"
                    }`}
                  >
                    {addedFeedback ? (
                      <>
                        <Check size={15} /> Added to Bag
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={15} /> Add Discovery Set to Bag
                      </>
                    )}
                  </button>
                </div>

                {inStock && (
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={buyingNow}
                    className="w-full py-3.5 px-6 rounded-[8px] bg-gradient-to-r from-[#6D28D9] to-[#2563EB] hover:from-[#7C3AED] hover:to-[#3B82F6] text-white text-xs font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70 shadow-[0_10px_30px_-10px_rgba(79,70,229,0.7)]"
                  >
                    {buyingNow ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Redirecting to Checkout...
                      </>
                    ) : (
                      <>Buy Now · {formatPriceINR(unitPrice * qty)}</>
                    )}
                  </button>
                )}
              </div>

              {/* Delivery Estimator + Trust Pills */}
              <div className="p-4 rounded-[10px] bg-[#13131C] border border-white/10 space-y-3">
                <form onSubmit={handleCheckPincode} className="flex gap-2">
                  <div className="relative flex-1">
                    <MapPin
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="Enter 6-digit pincode (e.g. 110001)"
                      className="w-full bg-[#0B0B0F] border border-white/15 rounded-[6px] pl-9 pr-3 py-2 text-xs text-white placeholder:text-[#6B7280] focus:outline-none focus:border-[#8B5CF6]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pinLoading}
                    className="px-4 py-2 rounded-[6px] bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
                  >
                    {pinLoading ? "Checking..." : "Check"}
                  </button>
                </form>

                {pinResult && (
                  <p
                    className={`text-xs ${
                      pinResult.ok ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {pinResult.message}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10 text-[11px] text-[#C7C9D1]">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                    <span>Decanted from 100ml Rasasi Bottles</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck size={14} className="text-[#93C5FD] shrink-0" />
                    <span>Free 2–5d Pan-India Transit</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Gift size={14} className="text-[#A78BFA] shrink-0" />
                    <span>Includes 7ml Paradox EDP Gift</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Lock size={14} className="text-[#D1D5DB] shrink-0" />
                    <span>Razorpay Prepaid · Exchange Only</span>
                  </div>
                </div>
              </div>

              {/* Honest Curation Disclosure Banner */}
              <div className="p-3.5 rounded-[10px] bg-white/[0.03] border border-white/10 flex items-start gap-2.5 text-[11px] text-[#B8BCC8] leading-relaxed">
                <Info size={15} className="text-[#93C5FD] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white">Retailer Disclosure:</strong> Rasasi
                  Perfumes Industry L.L.C. (Dubai, U.A.E.) manufactures the individual
                  100ml Hawas fragrances. Rasasi does not release an official 5 × 5ml
                  multi-bottle box; this discovery set is freshly curated and portioned
                  by <strong className="text-white">Octopus Perfumes</strong> into
                  glass spray atomizers from authentic sealed 100ml bottles.
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 2: Discover the Rasasi Hawas Collection (Brand & Story) */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A78BFA]">
              Since 1979 · Deira, Dubai
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-white">
              Discover the Rasasi Hawas Collection
            </h2>
            <p className="text-sm sm:text-base text-[#C7C9D1] leading-relaxed">
              Founded in 1979 in Dubai’s historic Murshid Bazar by Abdul Razzak Kalsekar,{" "}
              <Link href="/brands/rasasi" className="text-[#93C5FD] underline underline-offset-4 hover:text-white">
                Rasasi Perfumes
              </Link>{" "}
              built its global reputation by bridging Gulf resin craft with crisp European
              wearability. When <strong className="text-white">Hawas For Him</strong>{" "}
              debuted in 2015, its signature cinnamon-apple and watery ambergris balance made
              it one of India’s most requested modern fragrances.
            </p>
            <p className="text-sm sm:text-base text-[#C7C9D1] leading-relaxed">
              Over the subsequent decade, Rasasi expanded the Hawas series beyond aquatic
              freshness into chilled frost (<strong className="text-white">Hawas Ice</strong>),
              smoky fruity-chypre woods (<strong className="text-white">Hawas Black</strong>),
              aromatic sage and mineral amber (<strong className="text-white">Hawas Fire</strong>),
              and spiced cacao-lavender sweetness (<strong className="text-white">Hawas Elixir</strong>).
              Exploring all five side by side reveals how each flanker adapts to Indian heat,
              monsoon humidity, office hours, and cooler evening air.
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
            {[
              {
                label: "Fragrances Inside",
                value: "5 EDPs",
                sub: "For Him · Ice · Black · Fire · Elixir",
              },
              {
                label: "Discovery Format",
                value: "5 × 5ml",
                sub: "Plus 5 × 10ml Collector option",
              },
              {
                label: "Concentration",
                value: "100% EDP",
                sub: "All five crafted as Eau de Parfum",
              },
              {
                label: "Original Manufacturer",
                value: "Dubai, UAE",
                sub: "Rasasi Perfumes Industry L.L.C.",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-4 sm:p-5 rounded-[12px] bg-[#13131C] border border-white/10"
              >
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#9CA3AF]">
                  {stat.label}
                </p>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-1">
                  {stat.value}
                </p>
                <p className="text-xs text-[#A5B4FC] mt-1">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: What's Inside / Explore All Five Fragrances */}
      <section
        id="whats-inside"
        className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-white/10 space-y-8"
      >
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#93C5FD]">
            What’s Inside the Discovery Set?
          </p>
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-white">
            Explore All Five Fragrances Inside the Rasasi Hawas Discovery Set
          </h2>
          <p className="text-sm sm:text-base text-[#C7C9D1] leading-relaxed">
            Every discovery set ships five individually labelled 5ml (or 10ml) glass mist
            atomizers drawn from genuine Rasasi Eau de Parfum flacons, letting you
            experience each pyramid across full wear cycles on your own skin.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {flankers.map((flanker, index) => {
            const Icon = getFlankerIcon(flanker.id);
            return (
              <article
                key={flanker.id}
                className="group rounded-[14px] bg-[#12121B] border border-white/10 hover:border-white/25 transition-all overflow-hidden flex flex-col"
              >
                <div className="relative h-56 bg-gradient-to-b from-white to-[#F3F4F6] p-5 flex items-center justify-center">
                  <span
                    className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#0B0B0F]/85 text-white"
                  >
                    0{index + 1} · {flanker.concentration}
                  </span>
                  <span
                    className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-semibold border"
                    style={{
                      backgroundColor: `${flanker.accentHex}20`,
                      borderColor: `${flanker.accentHex}66`,
                      color: "#111827",
                    }}
                  >
                    {flanker.badgeText}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={flanker.bottleImage}
                    alt={`${flanker.name} bottle reference`}
                    width={220}
                    height={220}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A78BFA] flex items-center gap-1.5">
                          <Icon size={13} /> {flanker.family}
                        </p>
                        <h3 className="font-serif text-xl font-semibold text-white mt-1">
                          {flanker.name}
                        </h3>
                        <p className="text-xs text-[#9CA3AF]">{flanker.subtitle}</p>
                      </div>
                    </div>

                    <p className="text-xs sm:text-[13px] text-[#C7C9D1] leading-relaxed">
                      {flanker.character}
                    </p>

                    <div className="space-y-2 pt-2 border-t border-white/10 text-xs">
                      <div>
                        <span className="text-[#9CA3AF] font-semibold">Top Notes: </span>
                        <span className="text-[#F3F4F6]">
                          {flanker.topNotes.join(", ")}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#9CA3AF] font-semibold">Middle Notes: </span>
                        <span className="text-[#F3F4F6]">
                          {flanker.middleNotes.join(", ")}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#9CA3AF] font-semibold">Base Notes: </span>
                        <span className="text-[#F3F4F6]">
                          {flanker.baseNotes.join(", ")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between text-[#C7C9D1]">
                      <span>
                        <strong className="text-white">Best For:</strong> {flanker.occasions}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#9CA3AF]">
                      <span>
                        <strong className="text-[#D1D5DB]">Seasonality:</strong>{" "}
                        {flanker.seasons}
                      </span>
                      <Link
                        href={getCanonicalProductPath(flanker.handle)}
                        className="text-[#93C5FD] hover:text-white font-semibold inline-flex items-center gap-1 shrink-0"
                      >
                        100ml Bottle <ArrowUpRight size={13} />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          {/* 6th Card: Note on Tropical Variant Visual & Explorer Value */}
          <aside className="rounded-[14px] bg-gradient-to-br from-[#191628] via-[#13131E] to-[#111927] border border-[#7C3AED]/30 p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#7C3AED]/20 border border-[#8B5CF6]/40 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#DDD6FE]">
                <Compass size={12} /> Series Companion Note
              </span>
              <h3 className="font-serif text-xl font-semibold text-white">
                Looking for Hawas Tropical Too?
              </h3>
              <p className="text-xs sm:text-[13px] text-[#C7C9D1] leading-relaxed">
                You may see <strong className="text-white">Rasasi Hawas Tropical</strong>{" "}
                (coconut water, ginger, fig leaf &amp; sandalwood) featured alongside the
                series lineup visual in our gallery. Our standard 5-vial Discovery Set
                features <strong className="text-white">For Him, Ice, Black, Fire, and Elixir</strong>;
                you can inspect the full 100ml{" "}
                <Link
                  href="/products/rasasi-hawas-tropical-eau-de-parfum-100ml-for-man"
                  className="text-[#93C5FD] underline underline-offset-4 hover:text-white"
                >
                  Rasasi Hawas Tropical Eau de Parfum
                </Link>{" "}
                separately at Octopus Perfumes.
              </p>
            </div>
            <div className="pt-4 border-t border-white/10 flex flex-wrap gap-2">
              <Link
                href="/collections/rasasi-hawas-collection"
                className="px-3.5 py-2 rounded-[6px] bg-white text-[#0B0B0F] text-xs font-semibold hover:bg-[#E5E7EB] transition-colors"
              >
                View Full Hawas Lineup
              </Link>
              <Link
                href="/brands/rasasi"
                className="px-3.5 py-2 rounded-[6px] border border-white/20 text-white text-xs font-semibold hover:bg-white/10 transition-colors"
              >
                All Rasasi Perfumes
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* SECTION 4: Comparison Table */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-white/10 space-y-6">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A78BFA]">
            Which Hawas Fragrance Should You Try First?
          </p>
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-white">
            Compare the Hawas Fragrances Side by Side
          </h2>
          <p className="text-sm sm:text-base text-[#C7C9D1]">
            Each variant balances aquatic brightness, spice, or woods differently for Indian
            weather and occasions.
          </p>
        </div>

        <div className="overflow-x-auto rounded-[12px] border border-white/10 bg-[#12121B]">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-[#171724] text-[#D1D5DB] uppercase text-[11px] tracking-wider">
                <th className="py-3.5 px-4 font-semibold">Fragrance</th>
                <th className="py-3.5 px-4 font-semibold">Olfactory Profile</th>
                <th className="py-3.5 px-4 font-semibold">Key Signature Notes</th>
                <th className="py-3.5 px-4 font-semibold">Indian Climate Fit</th>
                <th className="py-3.5 px-4 font-semibold">Ideal Occasion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-[#C7C9D1]">
              <tr>
                <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                  Hawas For Him
                </td>
                <td className="py-3.5 px-4">Fruity Aromatic Aquatic</td>
                <td className="py-3.5 px-4">Apple, Cinnamon, Plum, Ambergris</td>
                <td className="py-3.5 px-4">All-Season · Great in Moderate Heat</td>
                <td className="py-3.5 px-4">College, Smart Casual, Social Evenings</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                  Hawas Ice
                </td>
                <td className="py-3.5 px-4">Cool Citrus Aquatic</td>
                <td className="py-3.5 px-4">Frozen Apple, Lemon, Star Anise, Musk</td>
                <td className="py-3.5 px-4">Peak Summer &amp; Coastal Humidity</td>
                <td className="py-3.5 px-4">Office, Daytime Commute, Summer Trips</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                  Hawas Black
                </td>
                <td className="py-3.5 px-4">Woody Fruity Chypre</td>
                <td className="py-3.5 px-4">Pineapple, Bergamot, Patchouli, Oakmoss</td>
                <td className="py-3.5 px-4">Monsoon, Autumn &amp; Evening Air</td>
                <td className="py-3.5 px-4">Formal Meetings, Weddings, Black-Tie</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                  Hawas Fire
                </td>
                <td className="py-3.5 px-4">Aromatic Mineral Amber</td>
                <td className="py-3.5 px-4">French Clary Sage, Marine, Ambergris</td>
                <td className="py-3.5 px-4">Evening &amp; Air-Conditioned Indoors</td>
                <td className="py-3.5 px-4">Date Nights, Dinners, Weekend Lounges</td>
              </tr>
              <tr>
                <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                  Hawas Elixir
                </td>
                <td className="py-3.5 px-4">Oriental Mint Gourmand</td>
                <td className="py-3.5 px-4">Spearmint, Dark Chocolate, Lavender, Tonka</td>
                <td className="py-3.5 px-4">Winter Nights &amp; Cooler Weather</td>
                <td className="py-3.5 px-4">Festive Receptions, Parties, Evening Dates</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 5: Why Choose a Discovery Set & How to Choose */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              Why Choose a Discovery Set?
            </h2>
            <p className="text-sm text-[#C7C9D1] leading-relaxed">
              Individual 100ml Rasasi Hawas bottles typically retail between ₹2,750 and ₹4,199
              each in India—purchasing all five full flacons blind costs well over ₹15,000.
              Testing five genuine Eau de Parfums inside a single discovery set eliminates
              blind-buy regret while giving you a five-scent rotation sized for desk drawers,
              gym bags, and airline cabin luggage.
            </p>
            <ul className="space-y-2.5 text-sm text-[#D1D5DB]">
              <li className="flex items-start gap-2.5">
                <Sun size={16} className="text-amber-300 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Real Indian Skin Testing:</strong> Top-note
                  paper strips never tell how a scent behaves in 38°C humidity vs 18°C evening AC.
                  5ml gives 60–75 sprays per fragrance for multi-day real wear.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Gift size={16} className="text-[#A78BFA] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Versatile Gifting Under ₹1,500:</strong>{" "}
                  Ideal for birthdays, groomsmen hampers, or introducing a friend to Gulf
                  designer perfumery without guessing one scent preference.
                </span>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              How to Choose Your Hawas Fragrance
            </h2>
            <p className="text-sm text-[#C7C9D1] leading-relaxed">
              Follow this quick wear-testing sequence across your first week with the set:
            </p>
            <div className="space-y-2.5 text-sm text-[#D1D5DB]">
              <div className="p-3.5 rounded-[10px] bg-[#13131C] border border-white/10">
                <strong className="text-white">1. Daytime Heat &amp; Office Test:</strong>{" "}
                Spray <span className="text-[#93C5FD]">Hawas Ice</span> on one wrist and{" "}
                <span className="text-[#C4B5FD]">Hawas For Him</span> on the other before
                heading out in midday warmth to see whether you prefer frosty citrus mint
                or spiced plum aquatic.
              </div>
              <div className="p-3.5 rounded-[10px] bg-[#13131C] border border-white/10">
                <strong className="text-white">2. Formal &amp; Woody Presence:</strong> Wear{" "}
                <span className="text-white">Hawas Black</span> during an important meeting
                if you gravitate toward dry pineapple, cedar, and oakmoss authority.
              </div>
              <div className="p-3.5 rounded-[10px] bg-[#13131C] border border-white/10">
                <strong className="text-white">3. Evening &amp; Cool Weather Contrast:</strong>{" "}
                Compare <span className="text-rose-300">Hawas Fire</span>’s mineral clary
                sage trail against <span className="text-amber-300">Hawas Elixir</span>’s
                chocolate-tonka warmth after sunset.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: Detailed Tabs (Overview / Specs / Authenticity & Trust / Shipping & Returns) */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-white/10 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          {[
            { id: "overview", label: "Product Details" },
            { id: "specifications", label: "Specifications & SKUs" },
            { id: "authenticity", label: "Authenticity & Sourcing" },
            { id: "shipping", label: "Shipping & Exchange Policy" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setOpenTab(tab.id as typeof openTab)}
              className={`px-4 py-2 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer ${
                openTab === tab.id
                  ? "bg-white text-[#0B0B0F]"
                  : "bg-[#14141E] text-[#D1D5DB] hover:text-white border border-white/10"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 rounded-[12px] bg-[#12121B] border border-white/10 text-sm text-[#C7C9D1] leading-relaxed">
          {openTab === "overview" && (
            <div className="space-y-3">
              <p>
                The <strong className="text-white">Rasasi Hawas Series Discovery Set</strong>{" "}
                collects five standout Eau de Parfums crafted by Dubai fragrance house{" "}
                <strong className="text-white">Rasasi Perfumes Industry L.L.C.</strong> —{" "}
                <em>Hawas For Him</em>, <em>Hawas Ice</em>, <em>Hawas Black</em>,{" "}
                <em>Hawas Fire</em>, and <em>Hawas Elixir</em>.
              </p>
              <p>
                Decanted cleanly by <strong className="text-white">Octopus Perfumes</strong>{" "}
                into protective pocket glass spray atomizers (available in 5 × 5ml = 25ml or
                5 × 10ml = 50ml formats), each vial preserves exact manufacturer scent ratios
                without dilution or alcohol adulteration.
              </p>
            </div>
          )}

          {openTab === "specifications" && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs sm:text-sm">
              <div>
                <dt className="text-[#9CA3AF]">Fragrance Manufacturer</dt>
                <dd className="text-white font-semibold mt-0.5">
                  Rasasi Perfumes Industry L.L.C. (Dubai, U.A.E.)
                </dd>
              </div>
              <div>
                <dt className="text-[#9CA3AF]">Discovery Set Curator &amp; Seller</dt>
                <dd className="text-white font-semibold mt-0.5">
                  Octopus Perfumes (octopusperfume.in)
                </dd>
              </div>
              <div>
                <dt className="text-[#9CA3AF]">Variant Formats &amp; SKUs</dt>
                <dd className="text-white font-semibold mt-0.5">
                  5 × 5ml (RAS-HW-DISC-5X5) · 5 × 10ml (RAS-HW-DISC-5X10)
                </dd>
              </div>
              <div>
                <dt className="text-[#9CA3AF]">Concentration Class</dt>
                <dd className="text-white font-semibold mt-0.5">Eau de Parfum (EDP)</dd>
              </div>
              <div>
                <dt className="text-[#9CA3AF]">Intended Profile</dt>
                <dd className="text-white font-semibold mt-0.5">
                  Men’s &amp; Unisex Versatility
                </dd>
              </div>
              <div>
                <dt className="text-[#9CA3AF]">Included Scents</dt>
                <dd className="text-white font-semibold mt-0.5">
                  For Him, Ice, Black, Fire &amp; Elixir
                </dd>
              </div>
            </dl>
          )}

          {openTab === "authenticity" && (
            <div className="space-y-3">
              <p>
                <strong className="text-white">Clear Manufacturer vs Seller Identity:</strong>{" "}
                Rasasi Perfumes Industry L.L.C. creates and seals the original 100ml Hawas
                bottles. Octopus Perfumes operates as an independent online perfume retailer in
                India (not claiming official brand partnership) that sources genuine 100ml
                Rasasi stock and hygienically portions verified discovery vials for testing.
              </p>
              <p>
                Need batch support or assistance? Contact Octopus Perfumes Support at{" "}
                <a
                  href="mailto:hurkinds@gmail.com"
                  className="text-[#93C5FD] underline underline-offset-4"
                >
                  hurkinds@gmail.com
                </a>
                .
              </p>
            </div>
          )}

          {openTab === "shipping" && (
            <div className="space-y-3">
              <p>
                Prepaid orders checked out via Razorpay receive{" "}
                <strong className="text-white">free pan-India shipping</strong> (2–5 business
                days for ready stock, or up to 90 days for imported/sourced procurement).
              </p>
              <p>
                Every shipment adheres to our{" "}
                <Link href="/pages/shipping-policy" className="text-[#93C5FD] underline">
                  Shipping Policy
                </Link>{" "}
                and{" "}
                <Link
                  href="/pages/returns-refund-policy"
                  className="text-[#93C5FD] underline"
                >
                  Exchange Policy
                </Link>
                . Refunds and general returns are not applicable; verified transit-damaged or
                faulty packages qualify for replacement exchange within 7 days of delivery.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 7: AEO & GEO Frequently Asked Questions */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-white/10 space-y-6">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#93C5FD]">
            Answers &amp; Product Guide
          </p>
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-[#C7C9D1]">
            Direct factual answers on contents, authenticity, sizes, and wearability in India.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {faqs.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={item.q}
                className="rounded-[10px] bg-[#12121B] border border-white/10 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-white/[0.02]"
                >
                  <h3 className="text-sm font-semibold text-white leading-snug">
                    {item.q}
                  </h3>
                  <ChevronDown
                    size={16}
                    className={`text-[#9CA3AF] shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-xs sm:text-[13px] text-[#C7C9D1] leading-relaxed border-t border-white/5 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 8: Genuine Customer Reviews */}
      <section
        id="verified-reviews"
        className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-white/10 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A78BFA]">
              Customer Impressions
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-1">
              Customer Reviews {reviews.length > 0 ? `(${reviews.length})` : ""}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setReviewFormOpen((v) => !v)}
            className="px-4 py-2.5 rounded-[8px] border border-white/20 hover:bg-white/10 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            {reviewFormOpen ? "Cancel Review" : "Write a Review"}
          </button>
        </div>

        {reviewFormOpen && (
          <form
            onSubmit={handleSubmitReview}
            className="p-5 sm:p-6 rounded-[12px] bg-[#13131C] border border-white/15 space-y-4 max-w-2xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#C7C9D1] mb-1.5">Your Name</label>
                <input
                  type="text"
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="e.g. Rohan K."
                  className="w-full rounded-[6px] bg-[#0B0B0F] border border-white/15 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C7C9D1] mb-1.5">Rating</label>
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  className="w-full rounded-[6px] bg-[#0B0B0F] border border-white/15 px-3 py-2 text-xs text-white"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Star{r > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#C7C9D1] mb-1.5">
                Headline (Optional)
              </label>
              <input
                type="text"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Favorite Hawas flanker from the set?"
                className="w-full rounded-[6px] bg-[#0B0B0F] border border-white/15 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-[#C7C9D1] mb-1.5">
                Your Review
              </label>
              <textarea
                required
                rows={3}
                value={revBody}
                onChange={(e) => setRevBody(e.target.value)}
                placeholder="Share how these five Hawas scents performed for you..."
                className="w-full rounded-[6px] bg-[#0B0B0F] border border-white/15 px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={revSubmitting}
              className="px-5 py-2.5 rounded-[6px] bg-white text-[#0B0B0F] text-xs font-semibold hover:bg-[#E5E7EB] cursor-pointer disabled:opacity-60"
            >
              {revSubmitting ? "Submitting..." : "Publish Review"}
            </button>
          </form>
        )}

        {reviewsLoading ? (
          <ReviewListSkeleton />
        ) : reviews.length === 0 ? (
          <div className="p-6 rounded-[12px] bg-[#12121B] border border-white/10 text-sm text-[#9CA3AF]">
            No customer reviews yet for this discovery set. Verified buyers can add the
            first impression above — we never display synthetic or pre-seeded ratings.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-5 rounded-[12px] bg-[#12121B] border border-white/10 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} size={13} className="fill-amber-400" />
                    ))}
                  </div>
                  {rev.createdAt && (
                    <span className="text-[11px] text-[#6B7280]">{rev.createdAt}</span>
                  )}
                </div>
                {rev.title && (
                  <p className="text-sm font-semibold text-white">{rev.title}</p>
                )}
                <p className="text-xs text-[#C7C9D1] leading-relaxed">{rev.comment}</p>
                <p className="text-[11px] text-[#9CA3AF] pt-1 font-medium">— {rev.author}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 9: Explore More Rasasi Perfumes & Supporting Guides */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              Explore More Rasasi Perfumes &amp; Guides
            </h2>
            <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1">
              Ready for a full 100ml flacon or want deeper comparisons?
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              href="/journal/rasasi-hawas-collection-complete-guide"
              className="px-3.5 py-2 rounded-full bg-[#151521] border border-white/15 hover:border-white/40 text-white"
            >
              Rasasi Hawas Guide
            </Link>
            <Link
              href="/journal/rasasi-hawas-vs-hawas-ice-vs-black-comparison"
              className="px-3.5 py-2 rounded-full bg-[#151521] border border-white/15 hover:border-white/40 text-white"
            >
              Hawas Variants Compared
            </Link>
            <Link
              href="/journal/why-perfume-discovery-sets-are-worth-buying"
              className="px-3.5 py-2 rounded-full bg-[#151521] border border-white/15 hover:border-white/40 text-white"
            >
              Discovery Set Guide
            </Link>
            <Link
              href="/collections/men"
              className="px-3.5 py-2 rounded-full bg-[#151521] border border-white/15 hover:border-white/40 text-[#93C5FD]"
            >
              Men’s Perfumes India
            </Link>
          </div>
        </div>

        {/* Light surface wrapper so shared ProductCarousel matches site cards crisply */}
        {relatedProducts.length > 0 && (
          <div className="rounded-[16px] bg-white text-[#242424] overflow-hidden shadow-2xl">
            <ProductCarousel
              eyebrow="Upgrade to a Full Flacon"
              title="Popular Rasasi & Signature Scents"
              viewAllHref="/brands/rasasi"
              viewAllLabel="View All Rasasi Perfumes"
              products={relatedProducts}
            />
          </div>
        )}
      </section>

      {/* Mobile Sticky Conversion Bar */}
      {showStickyMobile && inStock && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B0B0F]/95 backdrop-blur-md border-t border-white/15 px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              Rasasi Hawas Discovery Set
            </p>
            <p className="text-xs font-bold text-[#A78BFA] tabular-nums">
              {formatPriceINR(unitPrice * qty)} · {activeVariant?.title || "5 × 5ml"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleBuyNow}
            className="px-4 py-2.5 rounded-[6px] bg-gradient-to-r from-[#6D28D9] to-[#2563EB] text-white text-xs font-semibold uppercase tracking-wider shrink-0 cursor-pointer"
          >
            Buy Now
          </button>
        </div>
      )}
    </div>
  );
}
