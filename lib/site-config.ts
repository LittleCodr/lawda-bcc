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

export const SITE_SOCIAL_URLS = [
  "https://www.youtube.com/@TheHarshBeniwal",
  "https://www.instagram.com/harshbeniwal",
] as const;

export const HISTORICAL_HOSTNAMES = [
  "octopusperfume.in",
  "www.octopusperfume.in",
  "octopusperfumes.in",
  "www.octopusperfumes.in",
  "www.buyoctopusperfume.in",
  "buyoctopusperfume.in",
] as const;

export const STATIC_PRODUCT_BUILD_LIMIT = 4000;
