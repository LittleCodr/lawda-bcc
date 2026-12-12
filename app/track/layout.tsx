import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track Your Order | Octopus Perfumes India",
  robots: { index: false, follow: true },
};

export default function TrackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
