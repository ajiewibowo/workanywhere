"use client";

/**
 * Debug mode (?pwaDebug=1) allows developers to test the PWA install prompt UI
 * without relying on Chrome's beforeinstallprompt event.
 * Logs detailed state info to console in development only.
 */

import { useEffect, useState, useRef } from "react";
import { event } from "@/lib/gtag";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

const STORAGE_KEYS = {
  VISIT_COUNT: "wa_pwa_visit_count",
  DISMISSED: "wa_pwa_prompt_dismissed",
  INSTALLED: "wa_pwa_prompt_installed",
} as const;

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [visitCount, setVisitCount] = useState(0);
  const [hasScrolledEnough, setHasScrolledEnough] = useState(false);
  const [hasDismissed, setHasDismissed] = useState(false);
  const [hasInstalled, setHasInstalled] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isDebug, setIsDebug] = useState(false);
  const hasTrackedPromptShown = useRef(false);

  useEffect(() => {
    setIsMounted(true);

    // Guard against SSR - all window/localStorage access must be after this check
    if (typeof window === "undefined") return;

    // Check for debug mode query param
    const params = new URLSearchParams(window.location.search);
    if (params.has("pwaDebug")) {
      setIsDebug(true);
    }

    if (process.env.NODE_ENV === "development") {
      console.log("[PWA] prompt mounted");
    }

    // Check if already installed (standalone mode)
    const checkStandalone = () => {
      const standalone =
        window.matchMedia?.("(display-mode: standalone)").matches ||
        (window.navigator as any).standalone === true;
      setIsStandalone(standalone);
    };

    checkStandalone();

    // Increment and read visit count
    const currentVisitCount =
      parseInt(localStorage.getItem(STORAGE_KEYS.VISIT_COUNT) || "0", 10) + 1;
    localStorage.setItem(STORAGE_KEYS.VISIT_COUNT, currentVisitCount.toString());
    setVisitCount(currentVisitCount);

    // Check if user has previously dismissed or installed
    const dismissed = localStorage.getItem(STORAGE_KEYS.DISMISSED) === "true";
    const installed = localStorage.getItem(STORAGE_KEYS.INSTALLED) === "true";
    setHasDismissed(dismissed);
    setHasInstalled(installed);

    // Listen for beforeinstallprompt event
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      if (process.env.NODE_ENV === "development") {
        console.log("[PWA] beforeinstallprompt fired");
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Scroll listener to detect 50% scroll
    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const viewportHeight = window.innerHeight;
      const docHeight =
        document.documentElement.scrollHeight || document.body.scrollHeight;
      const scrolledRatio = (scrollTop + viewportHeight) / docHeight;

      if (scrolledRatio >= 0.5) {
        setHasScrolledEnough(true);
      }
    };

    // Check initial scroll position
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    // Listen for app installed event
    const handleAppInstalled = () => {
      localStorage.setItem(STORAGE_KEYS.INSTALLED, "true");
      setHasInstalled(true);
      setDeferredPrompt(null);
      event('pwa_installed');
    };

    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;

      if (choice.outcome === "accepted") {
        localStorage.setItem(STORAGE_KEYS.INSTALLED, "true");
        setHasInstalled(true);
      } else {
        localStorage.setItem(STORAGE_KEYS.DISMISSED, "true");
        setHasDismissed(true);
      }
    } catch (error) {
      // Silently handle errors (e.g., user closes prompt without choosing)
      console.error("PWA install prompt error:", error);
    } finally {
      setDeferredPrompt(null);
    }
  };

  const handleDismissClick = () => {
    localStorage.setItem(STORAGE_KEYS.DISMISSED, "true");
    setHasDismissed(true);
  };

  // Don't render anything until mounted (avoid hydration issues)
  if (!isMounted) {
    return null;
  }

  // Determine if we should show the prompt
  const shouldShow =
    (isDebug && !isStandalone) ||
    (!isStandalone &&
      deferredPrompt != null &&
      visitCount >= 2 &&
      hasScrolledEnough &&
      !hasDismissed &&
      !hasInstalled);

  // Development-only debug logging
  if (process.env.NODE_ENV === "development") {
    console.log("[PWA] Debug state", {
      isDebug,
      deferredPrompt: !!deferredPrompt,
      visitCount,
      hasScrolledEnough,
      hasDismissed,
      hasInstalled,
      isStandalone,
      shouldShow,
    });
  }

  if (!shouldShow) {
    return (
      <>
        {isDebug && (
          <div className="fixed bottom-2 right-2 text-[10px] text-muted-foreground opacity-60">
            [PWA Debug] Prompt hidden (conditions not met)
          </div>
        )}
      </>
    );
  }

  // Track when prompt is shown (only once)
  useEffect(() => {
    if (shouldShow && !hasTrackedPromptShown.current) {
      event('pwa_prompt_shown');
      hasTrackedPromptShown.current = true;
    }
  }, [shouldShow]);

  return (
    <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 sm:justify-end">
      <div className="flex w-full max-w-sm items-start gap-3 rounded-xl border border-border bg-background/95 p-3 shadow-lg backdrop-blur">
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold">
          📱
        </div>
        <div className="flex-1 text-sm">
          <div className="font-semibold text-foreground">Install WorkAnywhere</div>
          <p className="mt-1 text-xs text-muted-foreground">
            Get 1-tap access to remote jobs from your dock or home screen.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          <button
            type="button"
            className="rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            onClick={handleInstallClick}
          >
            Install
          </button>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
            onClick={handleDismissClick}
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}

