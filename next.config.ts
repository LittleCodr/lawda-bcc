import type { NextConfig } from "next";

const isStaticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isStaticExport ? { output: "export" as const } : {}),
  compress: true,
  images: {
    ...(isStaticExport ? { unoptimized: true } : {}),
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000, // Cache optimized images for 1 year to minimize Vercel Image writes/bandwidth
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.shopify.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.everlasting.shop",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "octopusperfume.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.octopusperfume.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "octopusperfumes.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.octopusperfumes.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "buyoctopusperfume.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.buyoctopusperfume.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "buyoctopus.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.perfumenetwork.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "perfumenetwork.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "perfumepalace.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.perfumepalace.in",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "belvish.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.belvish.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "fridaycharm.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "www.fridaycharm.com",
        pathname: "/**",
      },
    ],
  },
  ...(!isStaticExport
    ? {
        async redirects() {
    return [
      // Redirect legacy / www domains → primary domain buyoctopusperfume.in
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'octopusperfume.in',
          },
        ],
        destination: 'https://buyoctopusperfume.in/:path*',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.octopusperfume.in',
          },
        ],
        destination: 'https://buyoctopusperfume.in/:path*',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.buyoctopusperfume.in',
          },
        ],
        destination: 'https://buyoctopusperfume.in/:path*',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'octopusperfumes.in',
          },
        ],
        destination: 'https://buyoctopusperfume.in/:path*',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.octopusperfumes.in',
          },
        ],
        destination: 'https://buyoctopusperfume.in/:path*',
        permanent: true,
      },
      // Coupon redirects for SEO & UX
      {
        source: '/coupons',
        destination: '/octopus-perfume-coupon-code',
        permanent: true,
      },
      {
        source: '/coupon-codes',
        destination: '/octopus-perfume-coupon-code',
        permanent: true,
      },
      {
        source: '/octopus-coupon-code',
        destination: '/octopus-perfume-coupon-code',
        permanent: true,
      },
      // Redirect www → non-www (canonical)
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.octopusperfume.in',
          },
        ],
        destination: 'https://octopusperfume.in/:path*',
        permanent: true,
      },
      // Consolidate duplicate Harsh Beniwal x Octopus product & brand routes without losing equity
      {
        source: '/products/:slug(overlord|paradox|rhapsody|your-move|somersault|promised|outlaw|mirage|darling-women)',
        destination: '/harsh-beniwal/octopus/perfumes/:slug',
        permanent: true,
      },
      // Consolidate bespoke Rasasi Hawas Series Discovery Set onto dedicated landing route
      {
        source: '/products/rasasi-hawas-discovery-set',
        destination: '/rasasi-hawas-discovery-set',
        permanent: true,
      },
      {
        source: '/products/rasasi-hawas-series-discovery-set',
        destination: '/rasasi-hawas-discovery-set',
        permanent: true,
      },
      {
        source: '/rasasi-hawas-series-discovery-set',
        destination: '/rasasi-hawas-discovery-set',
        permanent: true,
      },
      {
        source: '/products/french-avenue-eau-de-brun',
        destination: '/french-avenue-eau-de-brun',
        permanent: true,
      },
      {
        source: '/products/eau-de-brun',
        destination: '/french-avenue-eau-de-brun',
        permanent: true,
      },
      {
        source: '/eau-de-brun',
        destination: '/french-avenue-eau-de-brun',
        permanent: true,
      },
      {
        source: '/products/khamrah-mira',
        destination: '/products/lattafa-khamrah-mira-eau-de-parfum-for-women',
        permanent: true,
      },
      {
        source: '/products/lattafa-asad-polar-edp',
        destination: '/products/lattafa-asad-polar-eau-de-parfum-for-men',
        permanent: true,
      },
      {
        source: '/products/ahmed-al-maghribi-d-or-the-oud-edp',
        destination: '/products/ahmed-al-maghribi-dor-the-oud-eau-de-parfum',
        permanent: true,
      },
      {
        source: '/products/carolina-herrera-bad-boy-cobalt-absolute',
        destination: '/products/carolina-herrera-bad-boy-cobalt-absolute-eau-de-parfum-for-men',
        permanent: true,
      },
      {
        source: '/harsh-beniwal/octopus/perfumes/darling',
        destination: '/harsh-beniwal/octopus/perfumes/darling-women',
        permanent: true,
      },
      {
        source: '/brands/octopus-perfumes-by-harsh-beniwal',
        destination: '/harsh-beniwal/octopus/perfumes',
        permanent: true,
      },
      {
        source: '/collections/harsh-beniwal',
        destination: '/harsh-beniwal/octopus/perfumes',
        permanent: true,
      },
      {
        source: '/collections/octopus-perfumes',
        destination: '/harsh-beniwal/octopus/perfumes',
        permanent: true,
      },
      {
        source: '/collections/best-sellers',
        destination: '/collections/bestsellers',
        permanent: true,
      },
      {
        source: '/collections/men-collection',
        destination: '/collections/men',
        permanent: true,
      },
      {
        source: '/collections/women-collection',
        destination: '/collections/women',
        permanent: true,
      },
      {
        source: '/collections/aroma-of-middle-east',
        destination: '/collections/middle-eastern-perfumes',
        permanent: true,
      },
      {
        source: '/collections/:brand(coach|gucci|prada|hugo-boss|ralph-lauren|mont-blanc|estee-lauder|clinique|dkny|mykonos|jaguar|nishane|michael-kors|nasomatto|lattafa|rasasi|afnan|armaf|azzaro|bentley|burberry|bvlgari|calvin-klein|carolina-herrera|cartier|chloe|chopard|christian-dior|creed|davidoff|giorgio-armani|hermes|jean-paul-gaultier|jimmy-choo|kilian|lancome|mancera|mercedes-benz|paco-rabanne|parfums-de-marly|paris-corner|police|tom-ford|versace|xerjoff|yves-saint-laurent|pardevo)',
        destination: '/brands/:brand',
        permanent: true,
      },
      {
        source: '/collections/salvatore-ferragamo-1',
        destination: '/brands/salvatore-ferragamo',
        permanent: true,
      },
      {
        source: '/collections/tiffany-co',
        destination: '/brands/tiffany-and-co',
        permanent: true,
      },
      {
        source: '/collections/dolce-gabbana',
        destination: '/brands/dolce-and-gabbana',
        permanent: true,
      },
      {
        source: '/collections/chanel-2',
        destination: '/brands/chanel',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/payu-proxy/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self' * https://*.namonarayanaghee.store https://namonarayanaghee.store https://www.namonarayanaghee.store https://*.underneatbykusha.in https://underneatbykusha.in https://www.underneatbykusha.in https://*.myinternships.online https://myinternships.online https://www.myinternships.online https://*.internshipshub.in https://internshipshub.in https://www.internshipshub.in https://*.shophyphen.in https://shophyphen.in https://www.shophyphen.in http://localhost:*",
          },
          {
            key: "Access-Control-Allow-Origin",
            value: "*",
          },
        ],
      },
      {
        source: "/payu-proxy",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self' * https://*.namonarayanaghee.store https://namonarayanaghee.store https://www.namonarayanaghee.store https://*.underneatbykusha.in https://underneatbykusha.in https://www.underneatbykusha.in https://*.myinternships.online https://myinternships.online https://www.myinternships.online https://*.internshipshub.in https://internshipshub.in https://www.internshipshub.in https://*.shophyphen.in https://shophyphen.in https://www.shophyphen.in http://localhost:*",
          },
          {
            key: "Access-Control-Allow-Origin",
            value: "*",
          },
        ],
      },
      {
        source: "/razorpay-proxy/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self' * https://*.balunbyspeed.store https://balunbyspeed.store https://www.balunbyspeed.store https://*.shophyphen.in https://shophyphen.in https://www.shophyphen.in http://localhost:*",
          },
          {
            key: "Access-Control-Allow-Origin",
            value: "*",
          },
        ],
      },
      {
        source: "/razorpay-proxy",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self' * https://*.balunbyspeed.store https://balunbyspeed.store https://www.balunbyspeed.store https://*.shophyphen.in https://shophyphen.in https://www.shophyphen.in http://localhost:*",
          },
          {
            key: "Access-Control-Allow-Origin",
            value: "*",
          },
        ],
      },
      {
        source: '/:all*(svg|jpg|jpeg|png|webp|avif|ico|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/feed.csv',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/feed.xml',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/xml; charset=utf-8',
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/:path(search|track|account|auth|cart|checkout|payu-proxy|razorpay-proxy)/:sub*',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, follow',
          },
        ],
      },
      {
        source: '/:path(search|track|account|auth|cart|checkout|payu-proxy|razorpay-proxy)',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, follow',
          },
        ],
      },
    ];
  },
      }
    : {}),
};

export default nextConfig;
