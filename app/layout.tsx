import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "WorkAnywhere.pro - Curated Remote Jobs",
  description: "Curated remote jobs from around the world. Find your next remote opportunity.",
  keywords: ["remote jobs", "work from home", "remote work", "telecommute"],
  openGraph: {
    title: "WorkAnywhere.pro - Curated Remote Jobs",
    description: "Curated remote jobs from around the world",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
