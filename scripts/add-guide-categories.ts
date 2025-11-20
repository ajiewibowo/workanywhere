/**
 * Script to automatically assign categories to MDX guides in /content/guides
 *
 * Usage: npx tsx scripts/add-guide-categories.ts
 *
 * This script:
 * - Reads all .mdx files in content/guides
 * - Parses frontmatter using gray-matter
 * - Infers a category based on filename/slug/title using keyword rules
 * - Updates the category field in frontmatter
 * - Writes the file back to disk
 */

import * as fs from 'fs';
import * as path from 'path';
import matter from 'gray-matter';

/**
 * Fix frontmatter by quoting values that contain colons
 * This helps gray-matter parse YAML correctly
 */
function fixFrontmatterQuoting(content: string): string {
  const frontmatterRegex = /^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/;
  const match = content.match(frontmatterRegex);

  if (!match) {
    return content;
  }

  const frontmatterStr = match[1];
  const body = match[2];

  // Process each line and quote values that contain colons and aren't already quoted
  const lines = frontmatterStr.split('\n');
  const fixedLines = lines.map(line => {
    // Skip empty lines or lines that are already arrays
    if (!line.trim() || line.trim().startsWith('[')) {
      return line;
    }

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) {
      return line;
    }

    const key = line.slice(0, colonIndex);
    const value = line.slice(colonIndex + 1).trim();

    // If value contains a colon and isn't already quoted, quote it
    if (value.includes(':') && !value.startsWith('"') && !value.startsWith("'")) {
      return `${key}: "${value}"`;
    }

    return line;
  });

  return `---\n${fixedLines.join('\n')}\n---\n${body}`;
}

// Category inference logic
function inferCategory(slug: string, title?: string): string {
  const slugLower = slug.toLowerCase();
  const titleLower = title?.toLowerCase() || '';
  const combined = `${slugLower} ${titleLower}`.toLowerCase();

  // 1. Country & Visa Guides
  const countryVisaKeywords = [
    'visa', 'visas', 'digital nomad', 'digital-nomad', 'nomad visas', 'nomad visa',
    'from-indonesia', 'from-india', 'from-brazil', 'from-philippines', 'from-',
    'best-countries', 'best countries', 'remote work visas', 'work visas',
    'bali', 'portugal', 'spain', 'croatia', 'estonia', 'mexico', 'costa rica',
    'colombia', 'thailand', 'malaysia', 'indonesia', 'greece', 'malta', 'cyprus',
    'georgia', 'germany', 'france', 'italy', 'netherlands', 'czech republic',
    'argentina', 'brazil', 'chile', 'uruguay', 'panama', 'peru', 'ecuador',
    'uae', 'dubai', 'taiwan', 'japan', 'south korea', 'vietnam', 'singapore',
    'albania', 'serbia', 'hungary', 'romania', 'bulgaria', 'turkey'
  ];

  for (const keyword of countryVisaKeywords) {
    if (combined.includes(keyword)) {
      return 'Country & Visa Guides';
    }
  }

  // 2. Job-Specific Guides
  const jobSpecificKeywords = [
    '-jobs', 'jobs-', 'remote-',
    'developer', 'engineer', 'designer', 'marketer', 'writer', 'copywriter',
    'accountant', 'accounting', 'analyst', 'data-analyst', 'product-manager',
    'project-manager', 'ai-engineer', 'ml-engineer', 'backend', 'frontend',
    'fullstack', 'full-stack', 'mobile', 'devops', 'qa', 'support',
    'customer-success', 'virtual-assistant', 'sales', 'recruiter', 'hr',
    'content-writer', 'seo-specialist', 'social-media', 'graphic-designer',
    'ux-designer', 'ui-designer', 'video-editor', 'animator', 'translator',
    'transcriptionist', 'tutor', 'teacher', 'consultant', 'bookkeeper'
  ];

  for (const keyword of jobSpecificKeywords) {
    if (combined.includes(keyword)) {
      return 'Job-Specific Guides';
    }
  }

  // 3. Career Transitions
  const careerTransitionKeywords = [
    'no-experience', 'no experience', 'career-change', 'switch-career',
    'switch-to-remote', 'transition-to-remote', 'transition', 'from-student',
    'as-a-student', 'while-studying', 'from-office-job', 'entry-level',
    'beginner', 'beginners', 'getting started', 'first remote job',
    'break into', 'start career'
  ];

  for (const keyword of careerTransitionKeywords) {
    if (combined.includes(keyword)) {
      return 'Career Transitions';
    }
  }

  // 4. Productivity & Tools
  const productivityToolsKeywords = [
    'productivity', 'productive', 'tools', 'apps', 'software',
    'time-zones', 'time zones', 'best time zones', 'async-work', 'async work',
    'communication tools', 'collaboration tools', 'time management',
    'workspace', 'home office', 'equipment', 'setup', 'monitor', 'desk',
    'ergonomic', 'wifi', 'internet', 'vpn', 'security', 'password manager'
  ];

  for (const keyword of productivityToolsKeywords) {
    if (combined.includes(keyword)) {
      return 'Productivity & Tools';
    }
  }

  // 5. Lifestyle & Digital Nomad (check before Fundamentals to avoid false matches)
  const lifestyleKeywords = [
    'digital nomad', 'digital-nomad', 'nomad lifestyle', 'remote lifestyle',
    'travel while working', 'travel and work', 'work from anywhere',
    'location independent', 'expat', 'living abroad', 'work abroad',
    'work remotely abroad', 'working abroad'
  ];

  for (const keyword of lifestyleKeywords) {
    if (combined.includes(keyword)) {
      return 'Lifestyle & Digital Nomad';
    }
  }

  // 6. Remote Work Fundamentals
  const fundamentalsKeywords = [
    'what is remote work', 'what-is-remote-work', 'what is a remote job',
    'what-is-a-remote-job', 'how to get a remote job', 'how-to-get-remote-job',
    'how to find remote jobs', 'how-to-find-remote-jobs',
    'how to transition to remote work', 'legit remote jobs',
    'are remote jobs legit', 'remote work explained', 'async work explained',
    'remote basics', 'remote work 101', 'introduction to remote work',
    'getting started with remote', 'remote work guide',
    'interview', 'interviews',
    'resume', 'cv', 'cover letter', 'job application', 'apply',
    'job boards', 'job board', 'where to find', 'best sites',
    'best platforms', 'best websites'
  ];

  for (const keyword of fundamentalsKeywords) {
    if (combined.includes(keyword)) {
      return 'Remote Work Fundamentals';
    }
  }

  // Default fallback
  return 'General Guides';
}

async function processGuides() {
  const guidesDir = path.join(process.cwd(), 'content', 'guides');

  try {
    const files = fs.readdirSync(guidesDir);
    const mdxFiles = files.filter(file => file.endsWith('.mdx'));

    console.log(`\n📚 Found ${mdxFiles.length} MDX guides to process\n`);

    let updatedCount = 0;
    let unchangedCount = 0;
    let errorCount = 0;

    for (const file of mdxFiles) {
      const filePath = path.join(guidesDir, file);
      const slug = file.replace('.mdx', '');

      try {
        // Read file contents
        const fileContents = fs.readFileSync(filePath, 'utf8');

        // Try to parse with gray-matter
        let matterResult;
        try {
          matterResult = matter(fileContents);
        } catch (parseError) {
          // If parsing fails, manually fix the frontmatter by quoting problematic values
          const fixedContents = fixFrontmatterQuoting(fileContents);
          matterResult = matter(fixedContents);
        }

        // Get current category (if any)
        const oldCategory = matterResult.data.category || '(none)';

        // Infer new category
        const newCategory = inferCategory(slug, matterResult.data.title);

        // Update frontmatter
        matterResult.data.category = newCategory;

        // Serialize back to MDX with proper YAML formatting
        const newContents = matter.stringify(matterResult.content, matterResult.data);

        // Write back to file
        fs.writeFileSync(filePath, newContents, 'utf8');

        // Log the change
        if (oldCategory !== newCategory) {
          console.log(`✅ ${file}`);
          console.log(`   ${oldCategory} → ${newCategory}\n`);
          updatedCount++;
        } else {
          console.log(`⚪ ${file} (unchanged: ${newCategory})`);
          unchangedCount++;
        }
      } catch (error) {
        console.error(`❌ Error processing ${file}:`, error);
        errorCount++;
      }
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 Summary:');
    console.log(`   ✅ Updated: ${updatedCount}`);
    console.log(`   ⚪ Unchanged: ${unchangedCount}`);
    console.log(`   ❌ Errors: ${errorCount}`);
    console.log(`   📄 Total: ${mdxFiles.length}`);
    console.log('='.repeat(60) + '\n');

  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Run the script
processGuides();
