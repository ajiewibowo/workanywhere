import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ThemeProvider } from "./components/theme-provider";
import { Navbar } from "./components/navbar";
import { SiteFooter } from "./components/site-footer";
// PWA temporarily disabled
// import { PwaInstallPrompt } from "./components/pwa-install-prompt";
import { Toaster } from "sonner";
import { getSiteUrl } from "@/lib/site";
import { getHomepageOgImageUrl } from "@/lib/seo/og-images";
import PlausibleAnalytics from "./components/plausible-analytics";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "WorkAnywhere.pro – Remote Jobs Without Borders",
  description:
    "Discover legit remote jobs from real companies worldwide. Built for makers, freelancers, and digital nomads who work anywhere.",
  openGraph: {
    title: "WorkAnywhere.pro – Remote Jobs Without Borders",
    description:
      "Discover legit remote jobs from real companies worldwide. Built for makers, freelancers, and digital nomads who work anywhere.",
    url: getSiteUrl(),
    siteName: "WorkAnywhere.pro",
    type: "website",
    images: [
      {
        url: getHomepageOgImageUrl(),
        width: 1200,
        height: 630,
        alt: "WorkAnywhere.pro – Remote Jobs Without Borders",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "WorkAnywhere.pro – Remote Jobs Without Borders",
    description:
      "Discover legit remote jobs from real companies worldwide. Built for makers, freelancers, and digital nomads who work anywhere.",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" }, // default modern browsers
      { url: "/favicon.ico", type: "image/x-icon" }, // fallback for older browsers
    ],
    apple: [
      { url: "/favicon/apple-icon-180x180.png", sizes: "180x180", type: "image/png" },
    ],
    // PWA temporarily disabled
    // other: [
    //   {
    //     rel: "manifest",
    //     url: "/manifest.json",
    //   },
    //   ],
  },
  // manifest: "/manifest.json", // PWA temporarily disabled
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "WorkAnywhere.pro",
  },
  other: {
    "msapplication-TileColor": "#ffffff",
    "msapplication-TileImage": "/favicon/ms-icon-144x144.png",
    "msapplication-config": "/favicon/browserconfig.xml",
    "google-adsense-account": "ca-pub-2240868693928364",
    // Preconnect to Supabase for faster API calls (add via next.config.js head or metadata API)
    // "preconnect-supabase": process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const CF_ANALYTICS_TOKEN = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;

  // Organization & WebSite Schema for entity signals
  const baseUrl = getSiteUrl();
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://www.workanywhere.pro/#organization",
    "name": "WorkAnywhere.pro",
    "url": baseUrl,
    "logo": `${baseUrl}/favicon/android-icon-192x192.png`,
    "description": "Remote careers engine that discovers, ranks, and organizes remote jobs from ATS and company career pages for remote-first professionals.",
    "sameAs": [
      "https://twitter.com/workanywherepro",
    ],
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://www.workanywhere.pro/#website",
    "name": "WorkAnywhere.pro",
    "url": baseUrl,
    "publisher": {
      "@id": "https://www.workanywhere.pro/#organization"
    },
    "description": "Discover legit remote jobs from real companies worldwide. Built for makers, freelancers, and digital nomads who work anywhere.",
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": `${baseUrl}/remote-jobs?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased`}>
        {/* Organization & WebSite JSON-LD Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1 pt-[80px]">
              {children}
            </main>
            <SiteFooter />
          </div>
          <Toaster position="top-center" theme="dark" />
          {/* PWA temporarily disabled */}
          {/* <PwaInstallPrompt /> */}
        </ThemeProvider>

        {GA_MEASUREMENT_ID && process.env.NODE_ENV === "production" && (
          <>
            {/* Google Analytics 4 */}
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_MEASUREMENT_ID}', {
                  page_path: window.location.pathname,
                });
              `}
            </Script>
          </>
        )}

        {process.env.NODE_ENV === "production" && CF_ANALYTICS_TOKEN && (
          <>
            {/* Cloudflare Web Analytics */}
            <script
              defer
              src="https://static.cloudflareinsights.com/beacon.min.js"
              data-cf-beacon={`{"token": "${CF_ANALYTICS_TOKEN}"}`}
            />
          </>
        )}

        {/* Google AdSense */}
        {process.env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true' &&
          process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID && (
            <Script
              id="google-adsense-script"
              async
              src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID}`}
              crossOrigin="anonymous"
              strategy="afterInteractive"
            />
          )}

        {/* Plausible Analytics */}
        <PlausibleAnalytics />
      </body>
    </html>
  );
}
