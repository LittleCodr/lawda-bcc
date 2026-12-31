import { getPriceStats, type PriceRow } from "@/lib/price-stats";

export const dynamic = "force-static";

export function GET() {
  const stats = getPriceStats();
  const lines = (group: string, rows: PriceRow[]) =>
    rows.map((r) => [group, `"${r.label.replace(/"/g, '""')}"`, r.count, r.low, r.median, r.high].join(","));
  const csv = [
    "group,name,listings,lower_quartile_inr,median_inr,upper_quartile_inr",
    ...lines("size", stats.sizes),
    ...lines("type_100ml", stats.tiers),
    ...lines("strength_100ml", stats.strengths),
    ...lines("house_100ml", stats.houses),
  ].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
}
