import { NewsletterSubscribeForm } from "./newsletter/newsletter-subscribe-form";

export function NewsletterSection() {
  return (
    <section className="py-16 border-t border-border text-center">
      <h2 className="text-2xl font-semibold mb-2">💌 Get weekly curated remote jobs</h2>
      <p className="text-muted-foreground mb-6">
        Subscribe to get the latest remote jobs directly in your inbox.
      </p>
      <NewsletterSubscribeForm />
    </section>
  );
}

