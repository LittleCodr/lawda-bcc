"use client";

import NextTopLoader from "nextjs-toploader";

export default function TopProgressBar() {
  return (
    <NextTopLoader
      color="#9A7953"
      initialPosition={0.12}
      crawlSpeed={140}
      height={3}
      crawl={true}
      showSpinner={false}
      easing="ease"
      speed={280}
      shadow="0 0 10px rgba(212, 175, 122, 0.75), 0 0 4px rgba(154, 121, 83, 0.6)"
      zIndex={1600}
    />
  );
}
