import { NextResponse } from "next/server";
import { CANONICAL_ORIGIN } from "@/lib/seo";

export const revalidate = false;

export async function GET() {
  return NextResponse.redirect(`${CANONICAL_ORIGIN}/feed.xml`, 308);
}
