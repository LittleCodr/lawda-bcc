import type { Metadata } from "next";
import AdminPortalClient from "@/components/AdminPortalClient";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Restricted Console",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function HiddenAdminPage() {
  return <AdminPortalClient />;
}
