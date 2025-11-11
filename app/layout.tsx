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

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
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
        url: `${getSiteUrl()}/og-image.png`,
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
      { url: "/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon/favicon.ico", sizes: "any" },
    ],
    apple: [
      { url: "/favicon/apple-icon-57x57.png", sizes: "57x57", type: "image/png" },
      { url: "/favicon/apple-icon-60x60.png", sizes: "60x60", type: "image/png" },
      { url: "/favicon/apple-icon-72x72.png", sizes: "72x72", type: "image/png" },
      { url: "/favicon/apple-icon-76x76.png", sizes: "76x76", type: "image/png" },
      { url: "/favicon/apple-icon-114x114.png", sizes: "114x114", type: "image/png" },
      { url: "/favicon/apple-icon-120x120.png", sizes: "120x120", type: "image/png" },
      { url: "/favicon/apple-icon-144x144.png", sizes: "144x144", type: "image/png" },
      { url: "/favicon/apple-icon-152x152.png", sizes: "152x152", type: "image/png" },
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
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const CF_ANALYTICS_TOKEN = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased`}>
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
      </body>
    </html>
  );
}
