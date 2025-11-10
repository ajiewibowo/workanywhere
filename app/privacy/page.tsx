import type { Metadata } from "next";
import { buildCanonical } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Privacy Policy – WorkAnywhere.pro",
  description: "Learn how WorkAnywhere.pro collects, uses, and protects your data when you browse remote job listings.",
  alternates: {
    canonical: buildCanonical("/privacy"),
  },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-semibold">Privacy Policy</h1>

      <div className="space-y-6">
        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Introduction</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            WorkAnywhere.pro is a remote job aggregator and job board that helps you discover
            remote work opportunities from companies around the world. This Privacy Policy explains
            how we collect, use, and protect your information when you use our website.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Information We Collect</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We collect information in the following ways:
          </p>
          <ul className="mb-3 ml-6 list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li>
              <strong className="text-foreground">Basic usage data:</strong> When you visit our
              site, we automatically collect information such as page views, clicks, device type,
              browser information, and general location data (country/city level).
            </li>
            <li>
              <strong className="text-foreground">Analytics data:</strong> We use analytics tools
              (like Google Analytics) to understand how visitors use our site, which pages are
              popular, and how users navigate through the site.
            </li>
            <li>
              <strong className="text-foreground">Advertising data:</strong> We use Google AdSense
              to display ads on our site. AdSense may use cookies and similar technologies to show
              personalized or non-personalized ads based on your browsing behavior and interests.
            </li>
            <li>
              <strong className="text-foreground">Data you provide:</strong> If you sign up for our
              newsletter, contact us, or submit a job posting form, we collect the information you
              voluntarily provide, such as your email address and any message content.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">How We Use Your Information</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We use the information we collect to:
          </p>
          <ul className="mb-3 ml-6 list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li>Operate and improve our website and services</li>
            <li>Measure site performance and understand user behavior through analytics</li>
            <li>Display relevant advertisements and measure ad performance</li>
            <li>Communicate with you if you contact us or subscribe to our newsletter</li>
            <li>Ensure the security and integrity of our site</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Cookies & Similar Technologies</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We use cookies and similar tracking technologies to enhance your experience, analyze
            site usage, and support advertising. Cookies are small text files stored on your device
            that help us remember your preferences and understand how you interact with our site.
          </p>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            If you are located in the European Economic Area (EEA), United Kingdom, or
            Switzerland, you will see a consent banner powered by a Google-certified Consent
            Management Platform (CMP) that allows you to manage your cookie preferences. You can
            adjust your preferences at any time through the CMP settings or your browser settings.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Third-Party Services</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We work with third-party services that may collect information about you:
          </p>
          <ul className="mb-3 ml-6 list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li>
              <strong className="text-foreground">Google AdSense:</strong> For displaying
              advertisements and measuring ad performance
            </li>
            <li>
              <strong className="text-foreground">Google Analytics:</strong> For website analytics
              and performance measurement
            </li>
            <li>
              <strong className="text-foreground">Email/newsletter providers:</strong> For managing
              newsletter subscriptions and communications
            </li>
            <li>
              <strong className="text-foreground">Monitoring services:</strong> For error tracking,
              uptime monitoring, and site performance
            </li>
          </ul>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            These third parties have their own privacy policies and terms of service. We encourage
            you to review them to understand how they handle your data.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Data Retention</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            We retain your information only for as long as necessary to fulfill the purposes
            described in this Privacy Policy, unless a longer retention period is required or
            permitted by law. When we no longer need your information, we will securely delete or
            anonymize it.
          </p>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Your Choices</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            You have control over your information:
          </p>
          <ul className="mb-3 ml-6 list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
            <li>
              <strong className="text-foreground">Cookie preferences:</strong> You can manage
              cookies through your browser settings or through the consent banner (if you are in
              the EEA/UK/Switzerland). Note that disabling certain cookies may affect site
              functionality.
            </li>
            <li>
              <strong className="text-foreground">Email communications:</strong> You can unsubscribe
              from our newsletter at any time by clicking the unsubscribe link in any email we send
              or by contacting us directly.
            </li>
            <li>
              <strong className="text-foreground">Analytics opt-out:</strong> You can opt out of
              Google Analytics by installing the{" "}
              <a
                href="https://tools.google.com/dlpage/gaoptout"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-2 hover:no-underline"
              >
                Google Analytics Opt-out Browser Add-on
              </a>
              .
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 mt-8 text-xl font-semibold">Contact</h2>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            If you have questions about this Privacy Policy or wish to exercise your privacy
            rights, please contact us at:
          </p>
          <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
            <a
              href="mailto:support@workanywhere.pro"
              className="text-primary underline underline-offset-2 hover:no-underline"
            >
              support@workanywhere.pro
            </a>
          </p>
        </section>
      </div>

      <p className="mt-12 text-xs text-muted-foreground">Last updated: 10 November 2025</p>
    </div>
  );
}

