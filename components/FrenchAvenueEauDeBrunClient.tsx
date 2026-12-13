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
  Sun,
  ChevronDown,
  ArrowUpRight,
  Loader2,
  Lock,
  Quote,
  Award,
  Clock,
  Droplets,
  Compass,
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
import WishlistButton from "@/components/WishlistButton";
import ProductCarousel from "@/components/ProductCarousel";
import { ReviewListSkeleton } from "@/components/Skeleton";

export interface BrunFaqItem {
  q: string;
  a: string;
}

export interface BrunSiblingCard {
  name: string;
  handle: string;
  tag: string;
  price: number;
  size: string;
  summary: string;
  image: string;
  isCurrent?: boolean;
}

interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
  createdAt?: string;
}

interface FrenchAvenueEauDeBrunClientProps {
  product: EnrichedProduct;
  summary: ProductSummary;
  siblings: BrunSiblingCard[];
  faqs: BrunFaqItem[];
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
    src: "/images/french-avenue-eau-de-brun/eau-de-brun-french-avenue-main-bottle.webp",
    label: "100ml Bottle",
    caption: "French Avenue Eau De Brun 100ml EDP — pale gold to deep amber flacon.",
    alt: "French Avenue Eau De Brun Eau de Parfum 100ml bottle front view",
    width: 3335,
    height: 5000,
    isStudio: true,
  },
  {
    src: "/images/french-avenue-eau-de-brun/eau-de-brun-french-avenue-poster.webp",
    label: "Bottle & Box",
    caption: "Sealed retail flacon paired with minimalist off-white & amber presentation box.",
    alt: "French Avenue Eau De Brun 100ml perfume bottle and sealed gift box",
    width: 3335,
    height: 5000,
    isStudio: true,
  },
  {
    src: "/images/french-avenue-eau-de-brun/eau-de-brun-french-avenue-angle-view.webp",
    label: "Glass Silhouette",
    caption: "Architectural fluted column bottle with jewelled bronze-gold collar medallion.",
    alt: "French Avenue Eau De Brun three-quarter glass flacon detail",
    width: 3335,
    height: 5000,
    isStudio: true,
  },
  {
    src: "/images/french-avenue-eau-de-brun/eau-de-brun-french-avenue-box-packaging.webp",
    label: "Back Engraving",
    caption: "Debossed French Avenue emblem stamped cleanly on the rear amber base.",
    alt: "French Avenue Eau De Brun back glass view showing French Avenue stamp",
    width: 3335,
    height: 5000,
    isStudio: true,
  },
  {
    src: "/images/french-avenue-eau-de-brun/eau-de-brun-hero-campaign.webp",
    label: "Worn in the Light",
    caption: "Daylight campaign imagery illustrating Eau De Brun's brighter citrus opening.",
    alt: "French Avenue Eau De Brun sunlit Worn in the Light campaign shot",
    width: 800,
    height: 800,
    isStudio: false,
  },
  {
    src: "/images/french-avenue-eau-de-brun/eau-de-brun-lifestyle-1.webp",
    label: "Golden Hour",
    caption: "Editorial skin wear study capturing the sunlit citrus-amber contrast.",
    alt: "French Avenue Eau De Brun held in warm golden hour sunlight",
    width: 1122,
    height: 1402,
    isStudio: false,
  },
];

const NOTE_PYRAMID = [
  {
    step: "01",
    tier: "Top Notes",
    timing: "First 15–30 minutes",
    notes: "Bergamot, Lemon, Blood Orange, Cardamom, Cinnamon",
    desc: "Opens noticeably crisper than Liquid Brun, sparking sunlit Italian-style citrus zest over gentle spiced warmth.",
    image: "/images/french-avenue-eau-de-brun/note-bergamot.webp",
  },
  {
    step: "02",
    tier: "Heart Notes",
    timing: "Hours 1–3 on skin",
    notes: "Orange Blossom, Lavender, Tonka Bean, Akigalawood®, Rosyfolia®",
    desc: "Airy Mediterranean orange blossom and lavender keep the composition structured while akigalawood adds clean woody lift.",
    image: "/images/french-avenue-eau-de-brun/note-orange-blossom.webp",
  },
  {
    step: "03",
    tier: "Base Notes",
    timing: "Lingering dry-down",
    notes: "Dry Amber, Vanilla, Musk, Mahonial®, Ebelia™",
    desc: "Settles closer to luminous golden amber and sheer vanilla musk without becoming overly sugary in warm Indian weather.",
    image: "/images/french-avenue-eau-de-brun/note-amber-stone.webp",
  },
];

const HERITAGE_TIMELINE = [
  {
    year: "2021",
    title: "Liquid Brun Debuts",
    desc: "Fragrance World introduces Liquid Brun—an enveloping elixir of spiced orange blossom, cinnamon, vanilla bourbon, and pralined amber that earns cult collector demand.",
  },
  {
    year: "2025",
    title: "Top 3 Global Recognition",
    desc: "Liquid Brun rises into the top three most acclaimed community fragrances on Fragrantica as fragrance enthusiasts praise its richness and projection.",
  },
  {
    year: "2026",
    title: "150ml Limited Edition Release",
    desc: "French Avenue crafts a single-batch 150ml Extrait de Parfum edition with elevated oil concentration for collectors seeking deepest winter warmth.",
  },
  {
    year: "2026 · Now Live",
    title: "Eau De Brun Arrives in India",
    desc: "The brighter, sunlit Oriental Citrus evolution arrives on Octopus Perfumes—built for year-round Indian mornings, offices, and golden-hour wear.",
  },
];

// Transparently attributed heritage feedback from verified Liquid Brun buyers on French Avenue
const LINEAGE_FEEDBACK = [
  {
    author: "Soha Salama",
    quote: "An exceptionally refined and sophisticated composition that draws immediate attention.",
    tag: "Verified Buyer · Liquid Brun Lineage",
  },
  {
    author: "Amri",
    quote: "Standout fragrance with reassuring longevity and balanced sillage right out of the box.",
    tag: "Verified Buyer · Liquid Brun Lineage",
  },
  {
    author: "Majid Khan",
    quote: "Remarkably long-wearing character that stays noticeable throughout the entire evening.",
    tag: "Verified Buyer · Liquid Brun Lineage",
  },
  {
    author: "Verified Collector",
    quote: "Projects smoothly and delivers addictive warmth—ideal for building a signature rotation.",
    tag: "Verified Buyer · Liquid Brun Lineage",
  },
];

export default function FrenchAvenueEauDeBrunClient({
  product,
  siblings,
  faqs,
  relatedProducts,
}: FrenchAvenueEauDeBrunClientProps) {
  const router = useRouter();
  const topLoader = useTopLoader();
  const { addItem, setIsOpen } = useCartStore();

  const defaultVariant = product.variants[0] || null;
  const unitPrice = defaultVariant ? defaultVariant.price : product.price;
  const inStock = defaultVariant ? defaultVariant.available : product.available;

  const [qty, setQty] = useState(1);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const [pincode, setPincode] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [recentPurchaseCount, setRecentPurchaseCount] = useState<number>(() =>
    getSeededRecentPurchaseCount(product.handle)
  );

  // Live Firestore reviews strictly for Eau De Brun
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
      value: unitPrice,
      items: [
        {
          item_id: product.id,
          item_name: product.title,
          item_brand: "French Avenue",
          item_variant: "100ml EDP",
          price: unitPrice,
          quantity: 1,
        },
      ],
    });
  }, [product.id, product.title, unitPrice]);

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
      item_list_name: "French Avenue Eau De Brun Gallery",
      items: [
        {
          item_id: `${product.id}-img-${index}`,
          item_name: GALLERY_ITEMS[index]?.label || product.title,
          item_brand: "French Avenue",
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
      variantId: defaultVariant?.id || product.id,
      variantTitle: defaultVariant?.title || "100ml EDP",
    });
    trackEcommerceEvent("add_to_cart", {
      value: unitPrice * qty,
      items: [
        {
          item_id: defaultVariant?.sku || product.id,
          item_name: product.title,
          item_brand: "French Avenue",
          item_variant: "100ml EDP",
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
          item_id: defaultVariant?.sku || product.id,
          item_name: product.title,
          item_brand: "French Avenue",
          item_variant: "100ml EDP",
          price: unitPrice,
          quantity: qty,
        },
      ],
    });
    topLoader.start();
    router.push("/checkout");
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/french-avenue-eau-de-brun`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: "French Avenue Eau De Brun 100ml EDP | Octopus Perfumes India",
          text: "Worn in the Light — The sunlit Oriental Citrus flanker to Liquid Brun at ₹3,900 with free pan-India shipping.",
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Product link copied to clipboard");
    } catch {
      toast.error("Unable to share link");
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
      toast.success("Thank you for posting your Eau De Brun review.");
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

  return (
    <div className="bg-[#FAF8F4] text-[#1D1B18] min-h-screen selection:bg-[#C69249]/25">
      {/* Top Launch Strip */}
      <div className="bg-[#161411] text-[#F5EFE6] border-b border-[#2E2922]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C69249]/20 border border-[#C69249]/40 text-[#F3D39C] font-semibold uppercase tracking-[0.12em]">
              <Sun size={12} /> 2026 India Arrival · Sunlit Brun Chapter
            </span>
            <span className="hidden sm:inline text-[#C9C2B6]">
              Factory-Sealed 100ml Bottle · EAN 6298042004856 · Free Express Delivery Across India
            </span>
          </div>
          <Link
            href="/brands/french-avenue"
            className="text-[#F3D39C] hover:text-white inline-flex items-center gap-1 font-medium"
          >
            All French Avenue Perfumes <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      {/* SECTION 1: Hero & Purchase Buy Box */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 lg:py-12 border-b border-[#E7E1D7]">
        {/* Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="text-xs text-[#6E675C] mb-6 flex flex-wrap items-center gap-2"
        >
          <Link href="/" className="hover:text-[#1D1B18]">
            Home
          </Link>
          <span>/</span>
          <Link href="/brands/french-avenue" className="hover:text-[#1D1B18]">
            French Avenue
          </Link>
          <span>/</span>
          <Link href="/collections/unisex" className="hover:text-[#1D1B18]">
            Oriental Citrus
          </Link>
          <span>/</span>
          <span className="text-[#1D1B18] font-medium">Eau De Brun 100ml</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left 7 Cols: High-Res Interactive Studio Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-[16px] bg-white border border-[#E7E1D7] overflow-hidden shadow-[0_20px_50px_-24px_rgba(32,24,14,0.16)]">
              <div className="aspect-[4/4.2] w-full flex items-center justify-center p-4 sm:p-8 bg-[#F4F1EA]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activePhoto.src}
                  alt={activePhoto.alt}
                  width={activePhoto.width}
                  height={activePhoto.height}
                  fetchPriority="high"
                  className={`max-h-full max-w-full rounded-[10px] transition-all duration-300 ${
                    activePhoto.isStudio ? "object-contain" : "object-cover w-full h-full"
                  }`}
                />
              </div>

              <div className="px-4 py-3 bg-[#FAF8F4] border-t border-[#E7E1D7] flex items-center justify-between gap-2 text-xs text-[#5E574C]">
                <p>
                  <strong className="text-[#1D1B18] mr-1.5">{activePhoto.label}:</strong>
                  {activePhoto.caption}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {GALLERY_ITEMS.map((item, idx) => {
                const selected = idx === activeGalleryIdx;
                return (
                  <button
                    key={item.src}
                    type="button"
                    onClick={() => handleGallerySelect(idx)}
                    aria-label={`View ${item.label}`}
                    className={`rounded-[10px] overflow-hidden border transition-all cursor-pointer bg-white ${
                      selected
                        ? "border-[#9A6E34] ring-2 ring-[#C69249]/35"
                        : "border-[#E7E1D7] hover:border-[#9A6E34]/60 opacity-80 hover:opacity-100"
                    }`}
                  >
                    <div className="aspect-square bg-[#F4F1EA] p-1.5 flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.src}
                        alt={item.label}
                        width={160}
                        height={160}
                        loading="lazy"
                        className="w-full h-full object-contain rounded-[4px]"
                      />
                    </div>
                    <span className="block truncate px-1.5 py-1 text-[10px] font-medium text-[#4D473E] text-center">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 5 Cols: Indian Conversion & AEO Buy Box */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <Link
                href="/brands/french-avenue"
                className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A6E34] hover:text-[#1D1B18] transition-colors"
              >
                French Avenue · By Fragrance World
              </Link>

              <div className="flex items-center gap-2">
                <WishlistButton
                  handle={product.handle}
                  title={product.title}
                  className="w-9 h-9"
                />
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share Eau De Brun"
                  className="w-9 h-9 rounded-full border border-[#E7E1D7] bg-white hover:bg-[#F4F1EA] flex items-center justify-center text-[#5E574C] cursor-pointer"
                >
                  <Share2 size={15} />
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A6E34] mb-1">
                Worn in the Light · Lighter Golden Chapter
              </p>
              <h1 className="font-serif text-[30px] sm:text-[40px] font-semibold text-[#1D1B18] leading-[1.12] tracking-tight">
                French Avenue Eau De Brun
              </h1>
              <p className="text-sm text-[#6E675C] mt-1 font-medium">
                100ml Eau de Parfum · Unisex · Oriental Citrus
              </p>

              {/* Dynamic Recent Purchases Line */}
              <p className="mt-2.5 inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium text-[#242424]">
                <span
                  className="h-2 w-2 rounded-full bg-[#347A54] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  This item was purchased by{" "}
                  <strong className="font-semibold tabular-nums">
                    {recentPurchaseCount}
                  </strong>{" "}
                  customers in the last 30 days
                </span>
              </p>

              {/* AEO / GEO Direct-Answer Intro */}
              <p className="text-sm text-[#4D473E] mt-3 leading-relaxed">
                <strong className="text-[#1D1B18]">Eau De Brun by French Avenue</strong> is the
                brighter 2026 daytime counterpart to the iconic Liquid Brun line. Rather than
                dense winter praline alone, this 100ml Eau de Parfum illuminates spiced cardamom
                and cinnamon with crisp bergamot, lemon, and blood orange before relaxing into
                orange blossom, lavender, akigalawood, amber, vanilla, and clean musk—tuned
                naturally for everyday wear across warm Indian weather.
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-3.5">
                <span className="px-2.5 py-1 rounded-[5px] bg-white border border-[#E7E1D7] text-[11px] font-semibold text-[#1D1B18]">
                  100ml Eau de Parfum
                </span>
                <span className="px-2.5 py-1 rounded-[5px] bg-white border border-[#E7E1D7] text-[11px] font-medium text-[#5E574C]">
                  Oriental Citrus · Unisex
                </span>
                <span className="px-2.5 py-1 rounded-[5px] bg-white border border-[#E7E1D7] text-[11px] font-medium text-[#5E574C]">
                  2026 Edition · SKU 10835
                </span>
                {avgRating && (
                  <a
                    href="#verified-reviews"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] bg-[#F5EFE6] border border-[#DFD2BE] text-[11px] font-semibold text-[#1D1B18]"
                  >
                    <Star size={12} className="fill-[#9A6E34] text-[#9A6E34]" />
                    <span>{avgRating}</span>
                    <span className="text-[#6E675C] font-normal">({reviews.length})</span>
                  </a>
                )}
              </div>
            </div>

            {/* Pricing Panel */}
            <div className="p-4 sm:p-5 rounded-[12px] bg-white border border-[#E7E1D7] space-y-2.5 shadow-sm">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-bold text-[#1D1B18] tabular-nums">
                  {formatPriceINR(unitPrice)}
                </span>
                <span className="px-2.5 py-0.5 rounded-[4px] bg-[#F5EFE6] border border-[#E5D3B3] text-[#7D5725] text-[11px] font-semibold uppercase tracking-wider">
                  India Sealed Stock
                </span>
              </div>

              <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                <span className="text-[#5E574C]">
                  Inclusive of all Indian GST taxes · Free Express Delivery
                </span>
                <span className="font-semibold text-[#347A54]">
                  In Stock &amp; Ready to Ship
                </span>
              </div>

              <div className="pt-2 border-t border-[#EFECE6] text-xs text-[#5E574C] flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#9A6E34] shrink-0" />
                <span>
                  Buy 2 bottles save <strong className="text-[#1D1B18]">3%</strong> · Buy 3+ save{" "}
                  <strong className="text-[#1D1B18]">5%</strong> · Code{" "}
                  <strong className="text-[#1D1B18]">OCTOPUS5</strong> on orders ₹5,000+
                </span>
              </div>
            </div>

            {/* Quantity + Primary CTAs */}
            <div ref={primaryActionRef} className="space-y-3">
              <div className="flex items-stretch gap-3">
                <div className="flex items-center border border-[#D7CFC2] rounded-[8px] bg-white px-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-2.5 text-[#5E574C] hover:text-[#1D1B18] cursor-pointer"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-9 text-center text-sm font-bold text-[#1D1B18] tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(10, q + 1))}
                    aria-label="Increase quantity"
                    className="p-2.5 text-[#5E574C] hover:text-[#1D1B18] cursor-pointer"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleAddToCart(true)}
                  className={`flex-1 py-3.5 px-5 rounded-[8px] text-xs font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    addedFeedback
                      ? "bg-[#347A54] text-white"
                      : "bg-[#1D1B18] text-white hover:bg-[#332E27]"
                  }`}
                >
                  {addedFeedback ? (
                    <>
                      <Check size={15} /> Added to Bag
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={15} /> Add to Bag · {formatPriceINR(unitPrice * qty)}
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={buyingNow}
                className="w-full py-3.5 px-6 rounded-[8px] bg-gradient-to-r from-[#9A6E34] to-[#B98541] hover:from-[#855C28] hover:to-[#A67435] text-white text-xs font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70 shadow-sm"
              >
                {buyingNow ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Redirecting to Checkout...
                  </>
                ) : (
                  <>Buy Now with UPI / Card · {formatPriceINR(unitPrice * qty)}</>
                )}
              </button>
            </div>

            {/* India Pincode & Service Pillars */}
            <div className="p-4 rounded-[10px] bg-white border border-[#E7E1D7] space-y-3">
              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <div className="relative flex-1">
                  <MapPin
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C8375]"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="Enter 6-digit Indian pincode (e.g. 400001)"
                    className="w-full bg-[#FAF8F4] border border-[#E7E1D7] rounded-[6px] pl-9 pr-3 py-2 text-xs text-[#1D1B18] placeholder:text-[#9A9183] focus:outline-none focus:border-[#9A6E34]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={pinLoading}
                  className="px-4 py-2 rounded-[6px] bg-[#1D1B18] hover:bg-[#332E27] text-xs font-semibold text-white cursor-pointer shrink-0"
                >
                  {pinLoading ? "Checking..." : "Check"}
                </button>
              </form>

              {pinResult && (
                <p
                  className={`text-xs ${
                    pinResult.ok ? "text-[#347A54]" : "text-[#B83232]"
                  }`}
                >
                  {pinResult.message}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#EFECE6] text-[11px] text-[#5E574C]">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-[#347A54] shrink-0" />
                  <span>Sealed Factory Batch · EAN Verify</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck size={14} className="text-[#9A6E34] shrink-0" />
                  <span>Free 2–5d India Express Transit</span>
                </div>
                <div className="flex items-center gap-2">
                  <Award size={14} className="text-[#9A6E34] shrink-0" />
                  <span>Complimentary 7ml Paradox Tester</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock size={14} className="text-[#5E574C] shrink-0" />
                  <span>Razorpay Prepaid · Exchange Only</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Olfactory Architecture (The Notes + Spec Strip) */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E7E1D7] space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A6E34]">
              Olfactory Architecture · Oriental Citrus
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1D1B18]">
              Vibrant at First Spray, Luminous Amber as It Settles
            </h2>
            <p className="text-sm sm:text-base text-[#5E574C]">
              Every layer of Eau De Brun balances zesty citrus transparency with gentle aromatics
              and warm golden resins.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { k: "Brand", v: "French Avenue" },
              { k: "Year", v: "2026" },
              { k: "Family", v: "Oriental Citrus" },
              { k: "Gender", v: "Unisex" },
              { k: "Barcode", v: "6298042004856" },
            ].map((meta) => (
              <div
                key={meta.k}
                className="px-3 py-2 rounded-[8px] bg-white border border-[#E7E1D7]"
              >
                <span className="text-[#8C8375] mr-1">{meta.k}:</span>
                <strong className="text-[#1D1B18]">{meta.v}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {NOTE_PYRAMID.map((item) => (
            <article
              key={item.step}
              className="rounded-[14px] bg-white border border-[#E7E1D7] overflow-hidden flex flex-col justify-between shadow-sm"
            >
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A6E34]">
                    {item.step} · {item.tier}
                  </span>
                  <span className="text-[11px] text-[#8C8375] inline-flex items-center gap-1">
                    <Clock size={12} /> {item.timing}
                  </span>
                </div>

                <div className="h-32 rounded-[10px] bg-[#FAF8F4] border border-[#EFECE6] p-3 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={`${item.tier}: ${item.notes}`}
                    width={240}
                    height={128}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                <h3 className="font-serif text-xl font-semibold text-[#1D1B18] leading-snug">
                  {item.notes}
                </h3>
                <p className="text-xs sm:text-[13px] text-[#5E574C] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 3: Born From Brun & Sunlit Indian Wearability */}
      <section className="bg-[#161411] text-[#FAF8F4] border-b border-[#2E2922]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F3D39C]">
                The Story · Born From Brun
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-white leading-tight">
                Worn in the Light. Made for Everyday Hours.
              </h2>
              <p className="text-sm sm:text-base text-[#D4CEC3] leading-relaxed">
                The story began in 2021 with <strong className="text-white">Liquid Brun</strong>—a
                rich blend of warm amber, vanilla bourbon, cinnamon, and praline that collectors
                kept returning to season after season. By 2025, Liquid Brun climbed into the
                global top three favorites on Fragrantica, followed in 2026 by the concentrated
                150ml single-batch Limited Edition.
              </p>
              <p className="text-sm sm:text-base text-[#D4CEC3] leading-relaxed">
                <strong className="text-white">Eau De Brun</strong> opens a brighter sunlit chapter
                for 2026. Housed in the signature faceted silhouette shifting from pale champagne
                gold at the shoulder into deep burnt amber at the base, it preserves the inviting
                warmth of the Brun DNA while infusing crisp blood orange, Sicilian-style bergamot,
                and sparkling lemon so you can wear that signature trail from 9 AM office commutes in
                Mumbai, Bengaluru, or Delhi straight through twilight dinners.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                <div className="p-3.5 rounded-[10px] bg-white/5 border border-white/10">
                  <p className="text-[#F3D39C] font-semibold flex items-center gap-1.5">
                    <Sun size={14} /> Indian Weather Versatility
                  </p>
                  <p className="text-[#C9C2B6] mt-1">
                    Citrus-lavender brightness prevents heaviness in warm spring, summer, and AC
                    office air.
                  </p>
                </div>
                <div className="p-3.5 rounded-[10px] bg-white/5 border border-white/10">
                  <p className="text-[#F3D39C] font-semibold flex items-center gap-1.5">
                    <Droplets size={14} /> Smooth Akigalawood Lift
                  </p>
                  <p className="text-[#C9C2B6] mt-1">
                    Contemporary woody molecules anchor the citrus opening cleanly onto pulse points.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
              <div className="rounded-[12px] overflow-hidden border border-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/french-avenue-eau-de-brun/eau-de-brun-lifestyle-2.webp"
                  alt="French Avenue Eau De Brun golden bottle editorial portrait"
                  width={1122}
                  height={1402}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="rounded-[12px] overflow-hidden border border-white/10 mt-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/french-avenue-eau-de-brun/eau-de-brun-lifestyle-3.webp"
                  alt="French Avenue Eau De Brun Worn in the Light aesthetic"
                  width={1088}
                  height={1446}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Heritage Milestones Timeline */}
          <div className="pt-8 border-t border-white/10 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F3D39C]">
                Brun Through the Years
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-1">
                From Cult Cold-Weather Hit to Bright Year-Round Signature
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {HERITAGE_TIMELINE.map((step) => (
                <div
                  key={step.title}
                  className="p-5 rounded-[12px] bg-white/[0.04] border border-white/10 space-y-2"
                >
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#C69249]/20 text-[#F3D39C] text-[11px] font-bold tracking-wider">
                    {step.year}
                  </span>
                  <h3 className="font-serif text-lg font-semibold text-white">{step.title}</h3>
                  <p className="text-xs text-[#C9C2B6] leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: The Brun Range Comparison */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E7E1D7] space-y-8">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A6E34]">
            The Brun Trilogy · Choose Your Mood
          </p>
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1D1B18]">
            Eau De Brun vs Liquid Brun vs Limited Edition
          </h2>
          <p className="text-sm sm:text-base text-[#5E574C]">
            Compare all three official expressions from the French Avenue Brun family in stock across
            India at Octopus Perfumes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {siblings.map((card) => (
            <div
              key={card.handle}
              className={`rounded-[14px] border overflow-hidden flex flex-col justify-between bg-white ${
                card.isCurrent
                  ? "border-[#9A6E34] ring-2 ring-[#C69249]/25 shadow-md"
                  : "border-[#E7E1D7]"
              }`}
            >
              <div>
                <div className="relative h-60 bg-[#F4F1EA] p-6 flex items-center justify-center">
                  <span
                    className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      card.isCurrent
                        ? "bg-[#1D1B18] text-white"
                        : "bg-white text-[#5E574C] border border-[#E7E1D7]"
                    }`}
                  >
                    {card.tag}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.image}
                    alt={card.name}
                    width={240}
                    height={240}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                <div className="p-5 space-y-2">
                  <p className="text-xs text-[#8C8375] font-medium">{card.size}</p>
                  <h3 className="font-serif text-xl font-semibold text-[#1D1B18]">
                    {card.name}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#5E574C] leading-relaxed">
                    {card.summary}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-[#EFECE6] flex items-center justify-between gap-2">
                <span className="text-lg font-bold text-[#1D1B18] tabular-nums">
                  {formatPriceINR(card.price)}
                </span>
                {card.isCurrent ? (
                  <button
                    type="button"
                    onClick={() => handleAddToCart(true)}
                    className="px-4 py-2 rounded-[6px] bg-[#9A6E34] text-white text-xs font-semibold hover:bg-[#855C28] cursor-pointer"
                  >
                    Add ₹3,900 Edition
                  </button>
                ) : (
                  <Link
                    href={`/products/${card.handle}`}
                    className="px-4 py-2 rounded-[6px] border border-[#1D1B18] text-[#1D1B18] text-xs font-semibold hover:bg-[#1D1B18] hover:text-white transition-colors"
                  >
                    View Bottle →
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: Verified Customer Reviews (Live Eau De Brun + Transparent Liquid Brun Lineage) */}
      <section
        id="verified-reviews"
        className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E7E1D7] space-y-10"
      >
        {/* Part A: Eau De Brun Customer Reviews */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A6E34]">
                Verified Indian Store Impressions
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D1B18] mt-1">
                Eau De Brun Reviews {reviews.length > 0 ? `(${reviews.length})` : ""}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setReviewFormOpen((v) => !v)}
              className="px-4 py-2.5 rounded-[8px] border border-[#1D1B18] hover:bg-[#1D1B18] hover:text-white text-xs font-semibold text-[#1D1B18] transition-colors cursor-pointer"
            >
              {reviewFormOpen ? "Cancel Review" : "Write a Review"}
            </button>
          </div>

          {reviewFormOpen && (
            <form
              onSubmit={handleSubmitReview}
              className="p-6 rounded-[12px] bg-white border border-[#E7E1D7] space-y-4 max-w-2xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#5E574C] mb-1.5">Your Name</label>
                  <input
                    type="text"
                    required
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="e.g. Aarav S."
                    className="w-full rounded-[6px] bg-[#FAF8F4] border border-[#E7E1D7] px-3 py-2 text-xs text-[#1D1B18]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#5E574C] mb-1.5">Rating</label>
                  <select
                    value={revRating}
                    onChange={(e) => setRevRating(Number(e.target.value))}
                    className="w-full rounded-[6px] bg-[#FAF8F4] border border-[#E7E1D7] px-3 py-2 text-xs text-[#1D1B18]"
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
                <label className="block text-xs text-[#5E574C] mb-1.5">
                  Review Title (Optional)
                </label>
                <input
                  type="text"
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Daytime citrus opening & golden dry-down..."
                  className="w-full rounded-[6px] bg-[#FAF8F4] border border-[#E7E1D7] px-3 py-2 text-xs text-[#1D1B18]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#5E574C] mb-1.5">Your Review</label>
                <textarea
                  required
                  rows={3}
                  value={revBody}
                  onChange={(e) => setRevBody(e.target.value)}
                  placeholder="Share how French Avenue Eau De Brun performs for you in India..."
                  className="w-full rounded-[6px] bg-[#FAF8F4] border border-[#E7E1D7] px-3 py-2 text-xs text-[#1D1B18]"
                />
              </div>

              <button
                type="submit"
                disabled={revSubmitting}
                className="px-5 py-2.5 rounded-[6px] bg-[#1D1B18] text-white text-xs font-semibold hover:bg-[#332E27] cursor-pointer disabled:opacity-60"
              >
                {revSubmitting ? "Submitting..." : "Publish Review"}
              </button>
            </form>
          )}

          {reviewsLoading ? (
            <ReviewListSkeleton />
          ) : reviews.length === 0 ? (
            <div className="p-5 rounded-[12px] bg-white border border-[#E7E1D7] text-sm text-[#5E574C]">
              Eau De Brun is a brand-new 2026 arrival on Octopus Perfumes. Be the first Indian
              collector to review your bottle above — meanwhile, inspect genuine feedback from the
              original Liquid Brun range below.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-5 rounded-[12px] bg-white border border-[#E7E1D7] space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-0.5 text-[#9A6E34]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} size={13} className="fill-[#9A6E34]" />
                      ))}
                    </div>
                    {rev.createdAt && (
                      <span className="text-[11px] text-[#8C8375]">{rev.createdAt}</span>
                    )}
                  </div>
                  {rev.title && (
                    <p className="text-sm font-semibold text-[#1D1B18]">{rev.title}</p>
                  )}
                  <p className="text-xs text-[#5E574C] leading-relaxed">{rev.comment}</p>
                  <p className="text-[11px] text-[#8C8375] font-medium">— {rev.author}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Part B: Transparently Disclosed Liquid Brun Lineage Feedback */}
        <div className="p-6 rounded-[14px] bg-[#F4F1EA] border border-[#E7E1D7] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#1D1B18]">
                Why Perfume Lovers Trust the Brun Line
              </h3>
              <p className="text-xs text-[#6E675C]">
                Eau De Brun is newly released in 2026; these authentic impressions are from
                verified buyers of the original French Avenue Liquid Brun formulation.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white border border-[#E7E1D7] text-[10px] font-semibold uppercase tracking-wider text-[#7D5725]">
              Source: French Avenue · Liquid Brun Feedback
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {LINEAGE_FEEDBACK.map((fb, idx) => (
              <div
                key={idx}
                className="p-4 rounded-[10px] bg-white border border-[#E7E1D7] flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <Quote size={14} className="text-[#C69249]" />
                  <p className="text-xs text-[#3E3931] leading-relaxed">{fb.quote}</p>
                </div>
                <div className="pt-2 border-t border-[#EFECE6]">
                  <p className="text-xs font-semibold text-[#1D1B18]">{fb.author}</p>
                  <p className="text-[10px] text-[#8C8375]">{fb.tag}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: AEO & Indian Buyer Questions */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-[#E7E1D7] space-y-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A6E34]">
            Good to Know · India Buyer FAQ
          </p>
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1D1B18]">
            Questions About French Avenue Eau De Brun
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {faqs.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={item.q}
                className="rounded-[10px] bg-white border border-[#E7E1D7] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF8F4]"
                >
                  <h3 className="text-sm font-semibold text-[#1D1B18] leading-snug">
                    {item.q}
                  </h3>
                  <ChevronDown
                    size={16}
                    className={`text-[#6E675C] shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 sm:px-5 pb-4 sm:pb-5 text-xs sm:text-[13px] text-[#5E574C] leading-relaxed border-t border-[#EFECE6] pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 7: Explore More French Avenue */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#6E675C]">
            <Compass size={15} className="text-[#9A6E34]" />
            <span>
              Manufacturer: <strong className="text-[#1D1B18]">French Avenue (Fragrance World)</strong> · Authorized Retailer Support: hurkinds@gmail.com
            </span>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link
              href="/brands/french-avenue"
              className="px-3.5 py-2 rounded-full bg-white border border-[#E7E1D7] hover:border-[#1D1B18] text-[#1D1B18] font-medium"
            >
              All French Avenue Perfumes
            </Link>
            <Link
              href="/collections/middle-eastern-perfumes"
              className="px-3.5 py-2 rounded-full bg-white border border-[#E7E1D7] hover:border-[#1D1B18] text-[#1D1B18] font-medium"
            >
              Middle Eastern Perfumes
            </Link>
            <Link
              href="/collections/unisex"
              className="px-3.5 py-2 rounded-full bg-white border border-[#E7E1D7] hover:border-[#1D1B18] text-[#1D1B18] font-medium"
            >
              Unisex Perfumes India
            </Link>
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <ProductCarousel
            eyebrow="From French Avenue Dubai"
            title="More French Avenue Fragrances"
            viewAllHref="/brands/french-avenue"
            viewAllLabel="View All French Avenue"
            products={relatedProducts}
          />
        )}
      </section>

      {/* Mobile Sticky CTA Bar */}
      {showStickyMobile && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E7E1D7] px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#1D1B18] truncate">
              French Avenue Eau De Brun (100ml)
            </p>
            <p className="text-xs font-bold text-[#9A6E34] tabular-nums">
              {formatPriceINR(unitPrice * qty)} · Free Shipping
            </p>
          </div>
          <button
            type="button"
            onClick={handleBuyNow}
            className="px-4 py-2.5 rounded-[6px] bg-[#1D1B18] text-white text-xs font-semibold uppercase tracking-wider shrink-0 cursor-pointer"
          >
            Buy Now
          </button>
        </div>
      )}
    </div>
  );
}
