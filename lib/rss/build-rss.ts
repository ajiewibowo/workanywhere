export interface RssJob {
  slug: string;
  title: string;
  company: string;
  location: string;
  posted_at: string;
  job_summary: string | null;
}

export interface RssChannelConfig {
  title: string;
  siteUrl: string;
  description: string;
  buildDate: Date;
}

export function getSiteUrl(): string {
  return (
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://workanywhere.pro"
  );
}

export function formatRssDate(date: Date): string {
  return date.toUTCString();
}

export function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function truncateDescription(text: string, maxLength: number = 550): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + "...";
}

export function buildRssItem(job: RssJob, siteUrl: string): string {
  const jobUrl = `${siteUrl}/jobs/${job.slug}`;
  const pubDate = formatRssDate(new Date(job.posted_at));
  const description = job.job_summary
    ? truncateDescription(job.job_summary)
    : `${job.title} at ${job.company} (${job.location})`;
  const escapedTitle = escapeXml(`${job.title} — ${job.company}`);

  return `    <item>
      <title>${escapedTitle}</title>
      <link>${jobUrl}</link>
      <guid>${jobUrl}</guid>
      <pubDate>${pubDate}</pubDate>
      <description><![CDATA[${description}]]></description>
    </item>`;
}

export function buildRssItems(jobs: RssJob[], siteUrl: string): string {
  return jobs.map((job) => buildRssItem(job, siteUrl)).join("\n");
}

export function buildRssChannel(config: RssChannelConfig, itemsXml: string): string {
  const { title, siteUrl, description, buildDate } = config;
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${siteUrl}</link>
    <description>${escapeXml(description)}</description>
    <language>en-us</language>
    <lastBuildDate>${formatRssDate(buildDate)}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;
}

export function buildEmptyRssChannel(config: RssChannelConfig): string {
  return buildRssChannel(config, "");
}

