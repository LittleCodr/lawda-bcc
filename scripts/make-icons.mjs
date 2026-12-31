// Writes components/icons.tsx from Phosphor Icons (MIT, https://phosphoricons.com).
// Only the shapes the site uses are copied, because the React package sends six weights of every icon.
// To add one: put "Name: phosphor-file-name" in ICONS and run `node scripts/make-icons.mjs`.
import fs from "node:fs";

const ICONS = {
  // Moving around
  ArrowDown: "arrow-down", ArrowLeft: "arrow-left", ArrowRight: "arrow-right", ArrowUpRight: "arrow-up-right",
  ChevronDown: "caret-down", ChevronLeft: "caret-left", ChevronRight: "caret-right", ChevronUp: "caret-up",
  ExternalLink: "arrow-square-out", Menu: "list", Search: "magnifying-glass", X: "x",
  // Doing things
  Check: "check", Copy: "copy", Download: "download-simple", Edit3: "pencil-simple", Expand: "arrows-out-simple",
  Eye: "eye", LogOut: "sign-out", Maximize2: "corners-out", Minus: "minus", Plus: "plus", RefreshCcw: "arrows-counter-clockwise",
  RefreshCw: "arrows-clockwise", RotateCcw: "arrow-counter-clockwise", Send: "paper-plane-tilt", Share2: "share-network",
  SlidersHorizontal: "sliders-horizontal", Trash2: "trash", ZoomIn: "magnifying-glass-plus",
  // Shopping
  Banknote: "money", BundleOffer: "seal-percent", Coupon: "ticket", CreditCard: "credit-card", Gift: "gift", Heart: "heart",
  Percent: "percent", ShoppingBag: "bag", ShoppingCart: "shopping-cart-simple", Star: "star-fill", Tag: "tag",
  // Orders and trust
  Authentic: "seal-check", Box: "cube", Building2: "buildings", Calendar: "calendar-blank", Clock: "clock", Lock: "lock-simple",
  MapPin: "map-pin", Package: "package", PackageCheck: "check-square-offset", PackageX: "x-square", Scale: "scales",
  ShieldAlert: "shield-warning", ShieldCheck: "shield-check", Truck: "truck", Warehouse: "warehouse",
  // Messages
  AlertCircle: "warning-circle", AlertTriangle: "warning", CheckCircle2: "check-circle", HelpCircle: "question", Info: "info",
  Loader2: "circle-notch", Mail: "envelope-simple", MessageCircle: "chat-circle", MessageSquare: "chat", Phone: "phone",
  Quote: "quotes", XCircle: "x-circle",
  // Scent and the rest
  BookOpen: "book-open", Compass: "compass", Database: "database", Droplets: "drop", FileText: "file-text", Flame: "flame",
  Flask: "flask", Moon: "moon", Snowflake: "snowflake", Sun: "sun", TrendingUp: "trend-up", User: "user", Users: "users",
  Video: "video-camera",
};

// Shown at 20px or more somewhere, so these also carry the finer drawing. Every other icon is only ever small.
const LARGE = new Set([
  "AlertCircle", "AlertTriangle", "Authentic", "Banknote", "Box", "Building2", "Calendar", "CheckCircle2", "Gift", "Heart",
  "Loader2", "Lock", "Mail", "Menu", "MessageSquare", "Package", "Percent", "RefreshCcw", "ShieldAlert", "ShoppingBag",
  "Truck", "User", "X", "ZoomIn",
]);

const dir = new URL("../node_modules/@phosphor-icons/core/assets/", import.meta.url);
const shape = (weight, file) =>
  [...fs.readFileSync(new URL(`${weight}/${file}.svg`, dir), "utf8").matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]).join("");

const lines = Object.entries(ICONS).map(([name, slug]) => {
  if (slug.endsWith("-fill")) return `export const ${name} = /* @__PURE__ */ icon("${shape("fill", slug)}");`;
  const bold = `"${shape("bold", `${slug}-bold`)}"`;
  return `export const ${name} = /* @__PURE__ */ icon(${bold}${LARGE.has(name) ? `, "${shape("regular", slug)}"` : ""});`;
});

fs.writeFileSync(
  new URL("../components/icons.tsx", import.meta.url),
  `// Made by scripts/make-icons.mjs from Phosphor Icons (MIT). Change the list there, not here.
import type { SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & { size?: number };

/** Below 20px the bolder drawing is used, so small icons keep the weight of the text beside them. */
const icon = (small: string, large = small) =>
  function Icon({ size = 24, ...props }: IconProps) {
    return (
      <svg viewBox="0 0 256 256" width={size} height={size} fill="currentColor" aria-hidden={props["aria-label"] ? undefined : true} {...props}>
        <path d={size < 20 ? small : large} />
      </svg>
    );
  };

${lines.join("\n")}
`
);
console.log(`${lines.length} icons written`);
