import type { Metadata } from "next";
import { buildCanonical } from "@/lib/seo";

// Homepage HARUS 100% static:
export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  alternates: {
    canonical: buildCanonical("/"),
  },
};

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="max-w-xl text-center space-y-4">
        <h1 className="text-3xl font-semibold">
          WorkAnywhere.pro is online ✅
        </h1>
        <p className="text-muted-foreground">
          Homepage sedang dalam mode pemulihan. Semua halaman lain tetap berfungsi
          seperti biasa.
        </p>
      </div>
    </main>
  );
}
