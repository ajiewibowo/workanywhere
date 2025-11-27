/**
 * Workable ATS Client
 * Fetches and normalizes job listings from Workable ATS (RSS feed)
 */

import Parser from 'rss-parser';
import { decodeHtmlEntities, stripHtml, sanitizeJobHtml } from '../html';
import { cleanDescription } from '../text';

export interface WorkableRSSItem {
  title?: string;
  link?: string;
  pubDate?: string;
  description?: string;
  content?: string;
  ['content:encoded']?: string;
  guid?: string;
  category?: string | string[];
}

export interface NormalizedJob {
  source_job_id: string | null;
  source_url: string;
  title: string;
  location: string | null;
  remote_policy: string | null;
  description_html: string | null;
  description_text: string;
  posted_at: Date | null;
  employment_type: string | null;
}

/**
 * Parse date safely
 */
function parseDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? null : date;
}

/**
 * Extract job ID from URL or use provided ID
 */
function extractJobId(url: string, fallbackId?: string): string | null {
  if (fallbackId) return String(fallbackId);
  const match = url.match(/\/(\d+)(?:\/|$)/);
  return match ? match[1] : null;
}

/**
 * Fetches and normalizes jobs from Workable ATS (RSS feed)
 * @param baseUrl - RSS feed URL
 * @returns Array of normalized jobs
 */
export async function fetchWorkableJobs(baseUrl: string): Promise<NormalizedJob[]> {
  try {
    const parser = new Parser<WorkableRSSItem>({
      customFields: {
        item: ['content:encoded'],
      },
      timeout: 30000,
    });

    const feed = await parser.parseURL(baseUrl);

    if (!feed.items || !Array.isArray(feed.items)) {
      throw new Error('Invalid Workable RSS feed: expected items array');
    }

    const normalized: NormalizedJob[] = [];

    for (const item of feed.items) {
      if (!item.title || !item.link) {
        console.warn(`[Workable] Skipping job (missing title or link)`);
        continue;
      }

      const sourceJobId = item.guid
        ? extractJobId(item.guid, item.guid)
        : extractJobId(item.link);

      const rawContent =
        (item as any)['content:encoded'] || item.content || item.description || '';
      const decodedContent = decodeHtmlEntities(rawContent);
      const sanitizedHtml = sanitizeJobHtml(decodedContent);
      const descriptionText = sanitizedHtml
        ? cleanDescription(stripHtml(sanitizedHtml))
        : '';

      const postedAt = parseDate(item.pubDate);

      // Try to extract location from categories
      let location: string | null = null;
      if (item.category) {
        const categories = Array.isArray(item.category) ? item.category : [item.category];
        location =
          (categories.find(
            (cat) => typeof cat === 'string' && cat.length > 0 && cat.length < 100
          ) as string | undefined) || null;
      }

      const remotePolicy = location?.toLowerCase().includes('remote') ? 'remote' : null;

      normalized.push({
        source_job_id: sourceJobId,
        source_url: item.link,
        title: decodeHtmlEntities(item.title.trim()),
        location: location ? decodeHtmlEntities(location) : null,
        remote_policy: remotePolicy,
        description_html: sanitizedHtml || null,
        description_text: descriptionText,
        posted_at: postedAt,
        employment_type: null,
      });
    }

    return normalized;
  } catch (error) {
    throw new Error(
      `Workable RSS error: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}
