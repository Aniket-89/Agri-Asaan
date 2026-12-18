import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

// A client with no session: it never reads or writes cookies, so a response
// built with it holds nothing user-specific and is safe for shared caches.
// Use only for data that anon may read under RLS (e.g. geo reference tables).
export function createSupabasePublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Supabase is not configured for server-side operations.");
  }

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
