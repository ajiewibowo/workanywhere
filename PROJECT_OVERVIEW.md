# WorkAnywhere.pro — Technical Overview

**Version:** 1.0  
**Date:** 2025  
**Audience:** Senior CTO / Technical Founder

---

## 1. Project Summary

**What it is:** WorkAnywhere.pro is a remote job aggregator that automatically collects, normalizes, and enriches job listings from public sources, then serves them through an SEO-optimized frontend.

**Problem it solves:** Remote job seekers waste time checking multiple job boards (Remotive, RemoteOK, We Work Remotely, plus dozens of ATS systems). Each source has different formats, duplicate postings, and inconsistent metadata. WorkAnywhere.pro aggregates everything into one searchable, normalized database.

**Who it's for:** Remote-first job seekers who want comprehensive coverage without manual checking. The platform also serves companies posting remote roles through ATS integrations.

**Current state:** Fully automated pipeline running in production. Data ingestion, deduplication, AI enrichment, and SEO optimization run daily via cron jobs. The system processes thousands of jobs per day with minimal manual intervention.

---

## 2. Tech Stack

**Frontend:**
- Next.js 16 (App Router)
- TypeScript (strict mode)
- Tailwind CSS 4
- shadcn/ui components
- React Server Components

**Backend & Infrastructure:**
- Vercel (hosting, edge functions, cron)
- Supabase (PostgreSQL database, RLS policies)
- Supabase Edge Functions (async workers)
- Node.js runtime for cron jobs

**Data Processing:**
- Axios + Cheerio (web scraping)
- RSS parsing (job board feeds)
- Structured data extraction (ATS APIs)

**AI & Enrichment:**
- OpenAI GPT-4o-mini (job/company enrichment)
- Claude/Cursor (development assistance)
- Structured retrieval for taxonomy mapping

**Monitoring & Operations:**
- Discord webhooks (cron reporting)
- Vercel Analytics
- Custom admin dashboard for pipeline health

---

## 3. Architecture Overview

### Data Flow

```
Job Boards (Remotive, RemoteOK, WWR)
    ↓
ATS Systems (Greenhouse, Lever, Workable, Ashby, Jobicy)
    ↓
[Scraping Layer] → Raw job data
    ↓
[Deduplication] → Checksum-based dedupe at DB level
    ↓
[Normalization] → Standardized schema (title, company, location, etc.)
    ↓
[AI Enrichment] → Job descriptions, company profiles, tech stack detection
    ↓
[SEO Layer] → Structured data, sitemaps, meta tags
    ↓
[Frontend] → Next.js pages with server-side rendering
```

### Key Design Decisions

**Async-first:** All heavy operations (scraping, enrichment, logo syncing) run asynchronously via cron jobs. The frontend serves cached/pre-computed data.

**Idempotent pipelines:** Every cron job can be safely re-run. Deduplication happens at the database level using checksums. Enrichment checks for existing data before calling AI APIs.

**Pragmatic normalization:** Not every job source has the same fields. The system normalizes what's available and gracefully handles missing data (e.g., salary, tech stack).

**Database-first deduplication:** Checksums are computed before insertion. Unique constraints prevent duplicates. This avoids complex in-memory deduplication logic.

### Cron Job Architecture

Daily pipeline (runs 03:00–04:10 WIB):
1. **Scraping:** Parallel scraping from all sources
2. **Deduplication:** Database-level dedupe
3. **Enrichment:** AI enrichment for jobs and companies
4. **Sync:** Logo fetching, domain enrichment, ATS sync
5. **Recalc:** Company insights, open positions count
6. **Health check:** Sitemap validation, DB connectivity

All cron jobs report to Discord with execution time, item counts, and error details.

---

## 4. How AI Is Used

### Development Assistance
- **Claude/Cursor:** Scaffolding new features, refactoring, test generation, documentation
- **Code review:** AI-assisted review of complex logic (enrichment pipelines, deduplication)
- **Type safety:** AI helps maintain strict TypeScript types across the codebase

### Product Features
- **Job enrichment:** GPT-4o-mini generates structured summaries, extracts skills, normalizes job descriptions
- **Company enrichment:** AI extracts company descriptions, tech stack, remote-first indicators
- **Taxonomy mapping:** LLMs map job titles to standardized role categories (e.g., "Senior Software Engineer" → "software-engineer")

### AI Cost Optimization
- Batch processing with concurrency limits
- Model selection (GPT-4o-mini for most tasks, GPT-4 only when needed)
- Idempotent enrichment (skip if already enriched)
- Rate limiting and retry logic

### Human Control
- Architecture decisions are human-made (AI suggests, human decides)
- Enrichment prompts are manually crafted and versioned
- Fallback logic for AI failures (graceful degradation)

---

## 5. Founder Notes

**Built solo:** Entire codebase developed by a single founder. No team, no external contractors. Timeline: ~6 months from initial prototype to production.

**Shipping philosophy:** Ship fast, iterate based on real usage. The first version was a simple scraper + Next.js frontend. Enrichment, ATS integrations, and SEO optimization came later based on user feedback and data quality needs.

**Async-first workflow:** The system is designed to run without constant monitoring. Cron jobs handle everything. Founder checks Discord reports in the morning to see overnight pipeline status. This allows building while maintaining a day job or other commitments.

**Technical debt:** Some areas are intentionally pragmatic (e.g., not every job has perfect metadata). The focus is on coverage and reliability over perfect data quality. Technical debt is documented and addressed incrementally.

**Scaling considerations:** Current architecture handles ~10K jobs/day comfortably. Database indexing is optimized for common queries (recent jobs, company pages, role categories). Future scaling may require read replicas or caching layers, but current setup is sufficient for early growth.

**What's next:** Focus shifts from "making the machine work" to:
- Monitoring & analytics (admin dashboard for pipeline health)
- Programmatic SEO (mass indexing of job/company pages)
- Monetization layer (Stripe integration, paid tiers)

---

## Technical Specifications

**Database:** PostgreSQL (Supabase)  
**Tables:** ~20 tables (jobs, companies, role_enriched, job_clicks, etc.)  
**Indexes:** Optimized for time-series queries and full-text search  
**RLS:** Row-level security enabled for admin operations

**API Endpoints:** ~40 routes (cron jobs, admin, public APIs)  
**Frontend Routes:** ~100+ dynamic routes (jobs, companies, roles, guides)  
**Build Time:** ~2–3 minutes (Next.js static generation)

**External Integrations:**
- Stripe (payment processing)
- Discord (monitoring webhooks)
- Buffer (social media posting)
- Logo.dev (company logo API)
- Clearbit (domain enrichment)

---

**Document Version:** 1.0  
**Last Updated:** 2025  
**Contact:** [Your contact info if needed]

