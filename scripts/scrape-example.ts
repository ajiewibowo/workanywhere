import axios from 'axios';
import * as cheerio from 'cheerio';
import { getSupabaseAdmin } from '../lib/supabase-client';
import { generateJobHash } from '../lib/hash';

interface JobData {
  title: string;
  company: string;
  location: string;
  source: string;
  source_url: string;
  apply_url: string;
  posted_at: string;
  checksum: string;
}

async function scrapeExampleJobs(): Promise<void> {
  const url = 'https://example.com/jobs';
  
  console.log(`🔍 Scraping ${url}...`);
  
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    
    const $ = cheerio.load(response.data);
    const jobs: JobData[] = [];
    
    // Parse job items - adjust selectors based on actual HTML structure
    $('.job-item').each((_, element) => {
      const $item = $(element);
      
      const title = $item.find('.job-title').text().trim() || 
                    $item.find('h2, h3').first().text().trim() ||
                    'Untitled Job';
      
      const company = $item.find('.company-name').text().trim() ||
                      $item.find('.company').text().trim() ||
                      'Unknown Company';
      
      const location = $item.find('.location').text().trim() ||
                       $item.find('.job-location').text().trim() ||
                       'Remote';
      
      const sourceUrl = $item.find('a').first().attr('href') || url;
      const applyUrl = $item.find('.apply-link').attr('href') ||
                       $item.find('a[href*="apply"]').attr('href') ||
                       sourceUrl;
      
      // Generate checksum for deduplication
      const checksum = generateJobHash({
        title,
        company,
        source: 'example',
        source_url: sourceUrl,
      });
      
      jobs.push({
        title,
        company,
        location,
        source: 'example',
        source_url: sourceUrl,
        apply_url: applyUrl.startsWith('http') ? applyUrl : new URL(applyUrl, url).toString(),
        posted_at: new Date().toISOString(),
        checksum,
      });
    });
    
    console.log(`📊 Found ${jobs.length} jobs`);
    
    if (jobs.length === 0) {
      console.log('⚠️  No jobs found. The example site may not have the expected structure.');
      console.log('💡 This is expected - you will replace this with real scrapers later.');
      return;
    }
    
    // Upsert jobs to Supabase
    const supabase = getSupabaseAdmin();
    let addedCount = 0;
    let updatedCount = 0;
    
    for (const job of jobs) {
      const { data, error } = await supabase
        .from('jobs')
        .upsert(
          {
            ...job,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: 'checksum',
          }
        )
        .select();
      
      if (error) {
        console.error(`❌ Error upserting job "${job.title}":`, error.message);
        continue;
      }
      
      if (data && data.length > 0) {
        // Check if this was an insert or update
        const existing = await supabase
          .from('jobs')
          .select('created_at')
          .eq('checksum', job.checksum)
          .single();
        
        if (existing.data) {
          const createdAt = new Date(existing.data.created_at);
          const now = new Date();
          const diffMinutes = (now.getTime() - createdAt.getTime()) / 1000 / 60;
          
          if (diffMinutes < 1) {
            addedCount++;
          } else {
            updatedCount++;
          }
        }
      }
    }
    
    console.log(`✅ Successfully processed ${jobs.length} jobs`);
    console.log(`   📥 Added: ${addedCount}`);
    console.log(`   🔄 Updated: ${updatedCount}`);
    
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(`❌ Network error: ${error.message}`);
      if (error.response) {
        console.error(`   Status: ${error.response.status}`);
      }
    } else {
      console.error('❌ Unexpected error:', error);
    }
    process.exit(1);
  }
}

// Run the scraper
scrapeExampleJobs()
  .then(() => {
    console.log('✨ Scraping completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Fatal error:', error);
    process.exit(1);
  });

