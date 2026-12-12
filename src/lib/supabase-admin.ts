import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://ojryiugayksczdflihqg.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable__4LzIPzQxfk5eCOrtYuiBA_m5udDkbc';

const supabaseUrl = (
  process.env['SUPABASE_URL'] ||
  process.env['VITE_SUPABASE_URL'] ||
  DEFAULT_SUPABASE_URL
).trim();

const supabaseServerKey = (
  process.env['SUPABASE_SERVICE_ROLE_KEY'] ||
  process.env['SUPABASE_SECRET_KEY'] ||
  process.env['SUPABASE_ANON_KEY'] ||
  process.env['VITE_SUPABASE_PUBLISHABLE_KEY'] ||
  process.env['VITE_SUPABASE_ANON_KEY'] ||
  DEFAULT_SUPABASE_PUBLISHABLE_KEY
).trim();

let cachedClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseServerKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return cachedClient;
}
