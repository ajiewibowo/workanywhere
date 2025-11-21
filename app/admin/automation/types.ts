export interface AutomationDirectoryTarget {
  id: string;
  slug: string;
  name: string;
  submit_url: string;
  listing_url: string | null;
  mode: 'manual' | 'auto';
  active: boolean;
  tags: string[] | null;
  priority: number | null;
  last_submitted_at: string | null;
  last_submit_status: string | null;
  last_submit_message: string | null;
  last_listing_check_at: string | null;
  last_listing_check_status: string | null;
  listing_status: 'listed' | 'not_found' | 'error' | 'unknown' | null;
  listing_error_count: number | null;
  listing_check_url: string | null;
  listing_check_strategy: "text" | "selector" | null;
  listing_check_selector: string | null;
  created_at: string;
  updated_at: string;
}

export interface AutomationDirectoryRun {
  id: string;
  type: 'submit' | 'listing_check';
  started_at: string;
  finished_at: string | null;
  status: string | null;
  total_directories: number | null;
  success_count: number | null;
  failed_count: number | null;
  skipped_count: number | null;
  trigger_source: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AutomationDirectoryRunItem {
  id: string;
  run_id: string;
  directory_id: string;
  slug: string;
  submit_status: string | null;
  submit_message: string | null;
  listing_status: string | null;
  listing_message: string | null;
  started_at: string;
  finished_at: string | null;
  created_at: string;
  updated_at: string;
}
