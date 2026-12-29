export const SITE_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_ORIGIN || "https://buyoctopusperfume.in"
).replace(/\/+$/, "");

export const SITE_HOST = SITE_ORIGIN.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");

export const BRAND_NAME = "Octopus Perfumes";
export const LEGAL_ENTITY_NAME = "Octopus Everlasting Gifts";
export const COMPANY_CIN = "U47722HR2025PTC133011";
export const COMPANY_GSTIN = "06AAECO7617A1ZR";

export const SITE_EMAILS = {
  support: "support@buyoctopusperfume.in",
  hello: "hello@buyoctopusperfume.in",
  bulk: "bulkorders@buyoctopusperfume.in",
  orders: "orders@buyoctopusperfume.in",
} as const;

// Only profiles the store itself controls belong here: they are published as the
// Organization's sameAs, which search and AI engines use to resolve who the store is.
export const SITE_SOCIAL_URLS: readonly string[] = [];

export const HISTORICAL_HOSTNAMES = [
  "www.buyoctopusperfume.in",
  "buyoctopusperfume.in",
] as const;

export const STATIC_PRODUCT_BUILD_LIMIT = 2000;

export const COMPLIMENTARY_GIFT = {
  id: "free-decant-naseem-aqua",
  title: "Decant/Sample Of Naseem Aqua Aqua Parfum 10ml For Men & Women",
  shortTitle: "Naseem Aqua Aqua Parfum 10ml Decant",
  subtitle: "Complimentary 10ML Aqua Parfum Sample (Worth ₹249)",
  image:
    "https://cdn.shopify.com/s/files/1/0268/8267/0792/files/61_ed29446f-9a7d-48bc-99be-b2400b562478.png?v=1710237049",
  valueInr: 249,
} as const;
