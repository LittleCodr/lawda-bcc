import type { Metadata } from "next";
import Link from "next/link";
import { formatPriceINR } from "@/lib/catalog-types";
import { getPriceStats, type PriceRow } from "@/lib/price-stats";
import { CANONICAL_ORIGIN } from "@/lib/seo";

const URL_PATH = "/perfume-prices-india";
const TITLE = "Perfume Prices in India: What a Bottle Costs | Octopus Perfumes";
const DESCRIPTION =
  "Median prices of original perfume in India by type, size, strength and house, worked out from every full bottle in the Octopus Perfumes catalogue.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${CANONICAL_ORIGIN}${URL_PATH}` },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${CANONICAL_ORIGIN}${URL_PATH}`, type: "article", images: ["/images/film/dor-the-oud.webp"] },
};

function PriceTable({ caption, first, rows }: { caption: string; first: string; rows: PriceRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-[15px] tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line-strong text-sm text-muted">
            <th scope="col" className="py-3 pr-4 font-medium">{first}</th>
            <th scope="col" className="py-3 pr-4 font-medium text-right">Median</th>
            <th scope="col" className="py-3 pr-4 font-medium text-right">Middle half of prices</th>
            <th scope="col" className="py-3 font-medium text-right">Listings</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-line">
              <th scope="row" className="py-3 pr-4 font-semibold text-ink">
                {r.href ? (
                  <Link href={r.href} className="underline underline-offset-4 decoration-line-strong hover:text-brand-ink">{r.label}</Link>
                ) : (
                  r.label
                )}
              </th>
              <td className="py-3 pr-4 text-right font-semibold">{formatPriceINR(r.median)}</td>
              <td className="py-3 pr-4 text-right whitespace-nowrap">{formatPriceINR(r.low)} to {formatPriceINR(r.high)}</td>
              <td className="py-3 text-right text-muted">{r.count.toLocaleString("en-IN")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PerfumePricesPage() {
  const stats = getPriceStats();
  const now = new Date();
  const updated = now.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const tier = (label: string) => stats.tiers.find((r) => r.label === label);
  const size = (label: string) => stats.sizes.find((r) => r.label === label);
  const [me, designer, niche] = [tier("Middle Eastern"), tier("Designer"), tier("Niche")];
  const [ml50, ml100] = [size("50 ml"), size("100 ml")];
  const cheapest = stats.houses[0];
  const dearest = stats.houses[stats.houses.length - 1];

  const faqs = [
    ml100 && {
      q: "How much does an original 100 ml perfume cost in India?",
      a: `The median is ${formatPriceINR(ml100.median)}. Half of the ${ml100.count.toLocaleString("en-IN")} full 100 ml bottles we list cost between ${formatPriceINR(ml100.low)} and ${formatPriceINR(ml100.high)}.`,
    },
    me && designer && {
      q: "Are Middle Eastern perfumes cheaper than designer perfumes?",
      a: `Yes. A 100 ml Middle Eastern perfume has a median price of ${formatPriceINR(me.median)}, against ${formatPriceINR(designer.median)} for a designer bottle of the same size.`,
    },
    niche && designer && {
      q: "How much more do niche perfumes cost?",
      a: `A 100 ml niche perfume has a median price of ${formatPriceINR(niche.median)}, about ${(niche.median / designer.median).toFixed(1)} times the designer median of ${formatPriceINR(designer.median)}.`,
    },
    ml50 && ml100 && {
      q: "Is a 100 ml bottle better value than 50 ml?",
      a: `Per millilitre, it is on average: the 100 ml median works out at ${formatPriceINR(Math.round(ml100.median / 100))} per ml and the 50 ml median at ${formatPriceINR(Math.round(ml50.median / 50))} per ml. The two groups hold different perfumes, so compare the exact bottle before you choose.`,
    },
  ].filter((f): f is { q: string; a: string } => Boolean(f));

  const url = `${CANONICAL_ORIGIN}${URL_PATH}`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        "@id": `${url}#dataset`,
        name: "Listed perfume prices in India by type, size, strength and house",
        description: DESCRIPTION,
        url,
        dateModified: now.toISOString().slice(0, 10),
        creator: { "@id": `${CANONICAL_ORIGIN}/#organization` },
        spatialCoverage: "India",
        isAccessibleForFree: true,
        variableMeasured: ["Median listed price in INR", "Lower quartile price in INR", "Upper quartile price in INR", "Number of listings"],
        distribution: { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${url}/prices.csv` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: CANONICAL_ORIGIN },
          { "@type": "ListItem", position: 2, name: "Perfume prices in India", item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };

  const h2 = "font-display text-3xl font-semibold tracking-[-0.025em] text-ink mb-3";
  return (
    <article className="bg-canvas">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="max-w-[860px] mx-auto px-4 sm:px-6 py-10 sm:py-16 text-body">
        <nav aria-label="Breadcrumb" className="text-sm text-muted mb-6">
          <Link href="/" className="hover:text-ink">Home</Link> / Perfume prices in India
        </nav>
        <h1 className="font-display text-[clamp(2.4rem,6vw,4.2rem)] font-semibold leading-[0.98] tracking-[-0.035em] text-ink">
          What perfume costs in India
        </h1>
        {ml100 && me && designer && niche && (
          <p className="mt-6 text-lg leading-relaxed text-ink">
            A full 100 ml bottle of original perfume has a median price of <strong>{formatPriceINR(ml100.median)}</strong> in India. Middle Eastern perfumes sit lowest at {formatPriceINR(me.median)}, designer bottles at {formatPriceINR(designer.median)} and niche at {formatPriceINR(niche.median)}.
          </p>
        )}
        <p className="mt-3 text-[15px] text-muted">
          Worked out from {stats.listings.toLocaleString("en-IN")} full bottles in our own catalogue. Updated {updated}.{" "}
          <a href={`${URL_PATH}/prices.csv`} download className="underline underline-offset-4">Download the figures as CSV</a>
        </p>

        <div className="mt-12 space-y-14">
          <section>
            <h2 className={h2}>By type, 100 ml</h2>
            <PriceTable caption="Price of a 100 ml bottle by type" first="Type" rows={stats.tiers} />
          </section>
          <section>
            <h2 className={h2}>By bottle size</h2>
            <PriceTable caption="Price by bottle size" first="Size" rows={stats.sizes} />
          </section>
          <section>
            <h2 className={h2}>By strength, 100 ml</h2>
            <PriceTable caption="Price of a 100 ml bottle by concentration" first="Strength" rows={stats.strengths} />
          </section>
          <section>
            <h2 className={h2}>By house, 100 ml</h2>
            {cheapest && dearest && (
              <p className="mb-3 text-[15px] leading-relaxed">
                Among the {stats.houses.length} houses with the most 100 ml bottles here, {cheapest.label} has the lowest median at {formatPriceINR(cheapest.median)} and {dearest.label} the highest at {formatPriceINR(dearest.median)}.
              </p>
            )}
            <PriceTable caption="Price of a 100 ml bottle by perfume house" first="House" rows={stats.houses} />
          </section>
          <section>
            <h2 className={h2}>Questions about perfume prices</h2>
            <dl className="divide-y divide-line">
              {faqs.map((f) => (
                <div key={f.q} className="py-5">
                  <dt className="text-lg font-semibold text-ink">{f.q}</dt>
                  <dd className="mt-1.5 text-[15px] leading-relaxed">{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h2 className={h2}>How we count</h2>
            <p className="text-[15px] leading-relaxed">
              Every figure is a listed selling price in this shop, taxes included, before any coupon. It is not a survey of other stores. We leave out samples, miniatures, decants, testers, gift sets and our own nine house scents, and we only show a group once it has at least 20 listings. The median is the price in the middle of the list; the middle half runs from the 25th to the 75th percentile. The page is recalculated each time the store is published.
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
