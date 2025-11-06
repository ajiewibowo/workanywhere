# WorkAnywhere.pro

A lightweight remote job aggregator that automatically scrapes job listings from public sources and displays them in a clean, SEO-friendly frontend.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Create a `.env.local` file in the root directory with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

You can find these values in your Supabase project settings under API.

### 3. Set Up Supabase Database

Create a `jobs` table in your Supabase database with the following schema:

```sql
create table jobs (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  company text not null,
  location text not null,
  source text not null,
  source_url text not null,
  apply_url text not null,
  posted_at timestamp with time zone not null,
  checksum text unique not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create index idx_jobs_posted_at on jobs(posted_at desc);
create index idx_jobs_checksum on jobs(checksum);
```

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### 5. Run the Scraper

```bash
npm run scrape:example
```

This will scrape example jobs (placeholder for now) and add them to your database.

## 📁 Project Structure

```
workanywhere/
├── app/
│   ├── layout.tsx      # Root layout with SEO meta
│   ├── page.tsx         # Main job listings page
│   └── globals.css      # Global styles
├── lib/
│   ├── supabase-client.ts  # Supabase client setup
│   └── hash.ts             # Hash utility for deduplication
└── scripts/
    └── scrape-example.ts   # Example scraper script
```

## 🛠️ Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run scrape:example` - Run example scraper

## 🔧 Tech Stack

- **Next.js 15** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Supabase** (PostgreSQL)
- **Axios** + **Cheerio** (for scraping)

## 📝 Next Steps

1. Replace the example scraper with real sources (Remotive, RemoteOK, etc.)
2. Set up cron jobs for automatic scraping
3. Deploy to Vercel
