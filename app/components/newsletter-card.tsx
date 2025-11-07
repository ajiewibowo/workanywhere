import { NewsletterSubscribeForm } from "./newsletter/newsletter-subscribe-form";

export function NewsletterCard() {
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-4 space-y-3">
      <h3 className="text-sm font-semibold">💌 Get remote jobs in your inbox</h3>
      <p className="text-xs text-muted-foreground">
        Subscribe to get the latest curated remote jobs every week.
      </p>
      <NewsletterSubscribeForm variant="compact" />
    </div>
  );
}

