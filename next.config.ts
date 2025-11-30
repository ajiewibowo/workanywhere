import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.logo.dev",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "remotive.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "remoteok.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.remotive.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.remoteok.com",
        pathname: "/**",
      },
      // Allow common logo hosting domains
      {
        protocol: "https",
        hostname: "logo.clearbit.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.cloudfront.net",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.s3.amazonaws.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.amazonaws.com",
        pathname: "/**",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/rss/:category.xml",
        destination: "/rss/:category",
      },
    ];
  },
  async headers() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const headers: Array<{
      source: string;
      headers: Array<{ key: string; value: string }>;
    }> = [];

    // Add preconnect for Supabase if URL is available
    if (supabaseUrl) {
      headers.push({
        source: "/:path*",
        headers: [
          {
            key: "Link",
            value: `<${supabaseUrl}>; rel=preconnect; crossorigin`,
          },
        ],
      });
    }

    return headers;
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "workanywhere.pro",
          },
        ],
        destination: "https://www.workanywhere.pro/:path*",
        permanent: true,
      },
      // Redirect /page/1 to / (query params will be preserved automatically)
      {
        source: "/page/1",
        destination: "/",
        permanent: true,
      },
      // Redirect /companies/page/1 to /companies (query params will be preserved automatically)
      {
        source: "/companies/page/1",
        destination: "/companies",
        permanent: true,
      },
      // Redirect old /jobs/category/:slug to new /remote-jobs/:slug
      {
        source: "/jobs/category/:slug",
        destination: "/remote-jobs/:slug",
        permanent: true,
      },
      // Redirect old /jobs/category/:slug/page/:page to new /remote-jobs/:slug/page/:page
      {
        source: "/jobs/category/:slug/page/:page",
        destination: "/remote-jobs/:slug/page/:page",
        permanent: true,
      },
      // Redirect incorrect Perplexity slug to canonical slug
      {
        source: "/companies/perplexity-ai",
        destination: "/companies/perplexity",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
