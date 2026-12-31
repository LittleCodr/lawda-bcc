import { getProductByHandle } from "@/lib/catalog";
import type { BrandTier, ProductSummary } from "@/lib/catalog-types";
import type { MosaicPhoto } from "@/lib/mosaic-gl";

/** One stop on the walk through the homepage arcade. The bottles themselves are packed into one image. */
export interface HeroStop {
  handle: string;
  name: string;
  house: string;
  /** Null when the bottle is sold out */
  price: number | null;
  department: string;
  href: string;
  count: number;
  houseCount: number;
  houses: string[];
}

/** A photo in the pull-back section; see lib/mosaic-gl.ts for crop, focus and cell. */
export interface PullBackScene extends MosaicPhoto {
  handle: string;
  name: string;
  house: string;
  price: number;
  notes: string;
  image: string;
}

/** One bottle on the sundial, out at its own hour. */
export interface DialBottle {
  handle: string;
  name: string;
  house: string;
  size: string;
  price: number;
  notes: { top: string[]; heart: string[]; base: string[] } | null;
  image: string;
  /** Colour of the light that falls through the glass */
  tone: string;
  shelf: string;
  href: string;
}

const WALK: (Pick<HeroStop, "handle" | "name" | "house" | "department" | "href" | "houses"> & { tier?: BrandTier })[] = [
  { handle: "ahmed-al-maghribi-dor-the-oud-eau-de-parfum", name: "D'or the Oud", house: "Ahmed Al Maghribi", department: "Entrance", href: "/collections/all", houses: [] },
  { handle: "versace-eros-parfum-for-men", name: "Eros Parfum", house: "Versace", department: "Designer", href: "/collections/designer-perfumes", houses: ["Dior", "Versace", "Armani"], tier: "designer" },
  { handle: "nishane-hacivat-extrait-de-parfum", name: "Hacivat", house: "Nishane", department: "Niche", href: "/collections/niche-perfumes", houses: ["Creed", "Nishane", "Parfums de Marly"], tier: "niche" },
  { handle: "lattafa-asad-polar-eau-de-parfum-for-men", name: "Asad Polar", house: "Lattafa", department: "Middle Eastern", href: "/collections/middle-eastern-perfumes", houses: ["Lattafa", "Rasasi", "Afnan"], tier: "middle-eastern" },
];

const PULL_BACK: Omit<PullBackScene, "price" | "notes">[] = [
  { handle: "lattafa-khamrah-mira-eau-de-parfum-for-women", name: "Khamrah Mira", house: "Lattafa", image: "/images/film/khamrah-mira.webp", width: 1200, height: 1200, crop: [0, 0, 1200], focus: [0.5, 0.46], cell: [14, 14] },
  { handle: "ahmed-al-maghribi-dor-the-oud-eau-de-parfum", name: "D'or the Oud", house: "Ahmed Al Maghribi", image: "/images/film/dor-the-oud.webp", width: 1400, height: 1304, crop: [48, 0, 1304], focus: [0.5, 0.47], cell: [13, 13] },
  { handle: "lattafa-asad-polar-eau-de-parfum-for-men", name: "Asad Polar", house: "Lattafa", image: "/images/film/asad-polar.webp", width: 1300, height: 1535, crop: [0, 110, 1300], focus: [0.5, 0.5], cell: [15, 15] },
  { handle: "french-avenue-eau-de-brun", name: "Eau De Brun", house: "French Avenue", image: "/images/film/eau-de-brun.webp", width: 1088, height: 1446, crop: [0, 40, 1088], focus: [0.66, 0.4], cell: [22, 10] },
];

// Lighter bottles in the morning, deeper ones after dark: two hours apart from 7 am to 11 pm
const SHELVES = {
  designer: { shelf: "Designer", href: "/collections/designer-perfumes" },
  niche: { shelf: "Niche", href: "/collections/niche-perfumes" },
  middleEastern: { shelf: "Middle Eastern", href: "/collections/middle-eastern-perfumes" },
};
const DIAL: Pick<DialBottle, "handle" | "name" | "tone" | "shelf" | "href">[] = [
  { handle: "armani-acqua-di-gio-profondo-parfum-for-men", name: "Acqua di Giò Profondo", tone: "#1d3f8f", ...SHELVES.designer },
  { handle: "nishane-hacivat-extrait-de-parfum", name: "Hacivat", tone: "#6b4415", ...SHELVES.niche },
  { handle: "creed-aventus-eau-de-parfum-1", name: "Aventus", tone: "#26242b", ...SHELVES.niche },
  { handle: "lattafa-khamrah-waha-eau-de-parfum-for-men", name: "Khamrah Waha", tone: "#06604c", ...SHELVES.middleEastern },
  { handle: "versace-eros-parfum-for-men", name: "Eros Parfum", tone: "#04606b", ...SHELVES.designer },
  { handle: "parfums-de-marly-haltane-eau-de-parfum-for-men", name: "Haltane", tone: "#23492d", ...SHELVES.niche },
  { handle: "rasasi-hawas-fire-eau-de-parfum-for-men", name: "Hawas Fire", tone: "#a30f2a", ...SHELVES.middleEastern },
  { handle: "afnan-9pm-elixir-for-men", name: "9PM Elixir", tone: "#8a3411", ...SHELVES.middleEastern },
  { handle: "dior-sauvage-elixir", name: "Sauvage Elixir", tone: "#0a2260", ...SHELVES.designer },
];

const topNotes = (handle: string) => (getProductByHandle(handle)?.notes?.top ?? []).slice(0, 3).join(", ");

/** Price and stock come from the catalogue; anything sold out is left out. */
const stocked = <T extends { handle: string }>(perfumes: ProductSummary[], picks: T[]) =>
  picks.flatMap((pick) => {
    const p = perfumes.find((x) => x.handle === pick.handle && x.available);
    return p ? [{ ...pick, price: p.price, notes: topNotes(p.handle) }] : [];
  });

export const pickHeroStops = (perfumes: ProductSummary[]): HeroStop[] =>
  WALK.map(({ tier, ...stop }) => {
    const shelf = tier ? perfumes.filter((p) => p.brandTier === tier) : perfumes;
    return {
      ...stop,
      price: perfumes.find((p) => p.handle === stop.handle && p.available)?.price ?? null,
      count: shelf.length,
      houseCount: new Set(shelf.map((p) => p.brandSlug)).size,
    };
  });

export const pickPullBack = (perfumes: ProductSummary[]): PullBackScene[] => stocked(perfumes, PULL_BACK);

export const pickDial = (perfumes: ProductSummary[]): DialBottle[] =>
  DIAL.flatMap((b) => {
    const p = perfumes.find((x) => x.handle === b.handle && x.available);
    if (!p) return [];
    const notes = getProductByHandle(b.handle)?.notes ?? null;
    return [{ ...b, house: p.brand, size: p.primarySize, price: p.price, notes, image: `/images/sundial/${b.handle}.webp` }];
  });
