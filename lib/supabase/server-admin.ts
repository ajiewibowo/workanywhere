import { createClient as createServerClient } from "@supabase/supabase-js";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!url || !key) throw new Error("Missing Supabase env (URL or SERVICE_ROLE_KEY)");
  return createServerClient(url, key, { auth: { persistSession: false } });
}

export function createServerAdminClient() {
  return createClient();
}