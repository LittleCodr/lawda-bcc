import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Secure Payment Gateway",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RazorpayProxyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-transparent">{children}</div>;
}
