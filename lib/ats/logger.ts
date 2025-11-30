/**
 * Structured Logger for ATS Sync Pipeline
 *
 * Provides consistent logging format for ATS sync operations.
 */

import { SyncOptions } from './syncCore';

export interface CompanyStats {
  inserted: number;
  updated: number;
  skipped: number;
  errorMessage: string | null;
}

export interface RunSummary {
  totalCompanies: number;
  totalJobs: number;
  inserted: number;
  updated: number;
  skipped: number;
  failed: number;
  duplicateKeyErrors?: number;
  invalidGreenhouseConfigs?: number;
  errors: number;
}

/**
 * Log the start of an ATS sync run
 */
export function logRunStart(options?: Partial<SyncOptions>): void {
  const timestamp = new Date().toISOString();
  console.log(`[ATS Sync] 🚀 Run started at ${timestamp}`);

  if (options?.dryRun) {
    console.log(`[ATS Sync] 🧪 DRY RUN MODE - No changes will be written to database`);
  }

  if (options?.providers && options.providers.length > 0) {
    console.log(`[ATS Sync] 🎯 Filtering providers: ${options.providers.join(', ')}`);
  }

  if (options?.companySlugs && options.companySlugs.length > 0) {
    console.log(`[ATS Sync] 🎯 Filtering companies: ${options.companySlugs.join(', ')}`);
  }

  if (options?.limitCompanies) {
    console.log(`[ATS Sync] 🔢 Limiting to ${options.limitCompanies} companies`);
  }

  if (options?.maxJobsPerCompany) {
    console.log(`[ATS Sync] 📊 Max jobs per company: ${options.maxJobsPerCompany}`);
  }

  if (options?.maxTotalJobsPerRun) {
    console.log(`[ATS Sync] 📊 Max total jobs per run: ${options.maxTotalJobsPerRun}`);
  }

  console.log(''); // Empty line for readability
}

/**
 * Log the start of processing a company
 */
export function logCompanyStart(companyName: string, atsType: string): void {
  console.log(`[ATS Sync] 🏢 Processing: ${companyName} (${atsType})`);
}

/**
 * Log the end of processing a company
 */
export function logCompanyEnd(
  companyName: string,
  atsType: string,
  stats: CompanyStats
): void {
  if (stats.errorMessage) {
    console.error(
      `[ATS Sync] ❌ ${companyName} (${atsType}) - Error: ${stats.errorMessage}`
    );
  } else {
    const total = stats.inserted + stats.updated + stats.skipped;
    console.log(
      `[ATS Sync] ✅ ${companyName} (${atsType}) - Processed ${total} jobs ` +
      `(inserted=${stats.inserted}, updated=${stats.updated}, skipped=${stats.skipped})`
    );
  }
}

/**
 * Log job processing result (optional, for detailed logging)
 */
export function logJobResult(
  jobTitle: string,
  status: 'inserted' | 'updated' | 'skipped' | 'failed',
  reason?: string
): void {
  const emoji = {
    inserted: '✨',
    updated: '🔄',
    skipped: '⏭️',
    failed: '❌',
  }[status];

  const message = reason ? ` - ${reason}` : '';
  console.log(`[ATS Sync]   ${emoji} ${status}: ${jobTitle}${message}`);
}

/**
 * Log the final summary of an ATS sync run
 */
export function logRunSummary(summary: RunSummary, dryRun: boolean = false): void {
  console.log('\n' + '='.repeat(60));
  console.log(`[ATS Sync] ✨ Run Summary ${dryRun ? '(DRY RUN)' : ''}`);
  console.log('='.repeat(60));
  console.log(`   📊 Total companies processed: ${summary.totalCompanies}`);
  console.log(`   📊 Total jobs processed: ${summary.totalJobs}`);
  console.log(`   ✅ Inserted: ${summary.inserted}`);
  console.log(`   🔄 Updated: ${summary.updated}`);
  console.log(`   ⏭️  Skipped: ${summary.skipped}`);

  if (summary.duplicateKeyErrors && summary.duplicateKeyErrors > 0) {
    console.log(`   ⚠️  Duplicate key errors (non-fatal): ${summary.duplicateKeyErrors}`);
  }

  if (summary.invalidGreenhouseConfigs && summary.invalidGreenhouseConfigs > 0) {
    console.log(`   ⚠️  Invalid Greenhouse configs: ${summary.invalidGreenhouseConfigs}`);
  }

  if (summary.errors > 0) {
    console.log(`   ❌ Errors: ${summary.errors}`);
  }

  console.log('='.repeat(60));

  if (dryRun) {
    console.log(`[ATS Sync] 🧪 DRY RUN completed - No changes were written to database`);
  }
}

/**
 * Log an error during sync
 */
export function logError(message: string, error?: unknown): void {
  const errorMsg = error instanceof Error ? error.message : String(error);
  console.error(`[ATS Sync] ❌ ERROR: ${message}`, errorMsg ? `- ${errorMsg}` : '');
}

/**
 * Log a warning during sync
 */
export function logWarning(message: string): void {
  console.warn(`[ATS Sync] ⚠️  WARNING: ${message}`);
}

/**
 * Log general info during sync
 */
export function logInfo(message: string): void {
  console.log(`[ATS Sync] ℹ️  ${message}`);
}
