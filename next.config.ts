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
    ];
  },
};

export default nextConfig;
