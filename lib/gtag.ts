export const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

declare global {
  interface Window {
    gtag: any;
  }
}

export const pageview = (url: string) => {
  if (!window.gtag || !GA_ID) return;
  window.gtag('config', GA_ID, { page_path: url });
};

export const event = (action: string, params?: Record<string, any>) => {
  if (!window.gtag || !GA_ID) return;
  window.gtag('event', action, params);
};

