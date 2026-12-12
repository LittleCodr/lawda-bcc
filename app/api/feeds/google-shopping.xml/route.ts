import { GET as getFeed } from "@/app/feed.xml/route";

export const revalidate = false;

export async function GET(request: Request) {
  return getFeed(request);
}
