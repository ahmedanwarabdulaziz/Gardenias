import { createClient } from '@supabase/supabase-js';
import 'server-only';

// Plain anonymous client for server-side reads of public data (categories,
// services, staff, social links). Deliberately does NOT read cookies —
// using the cookie-aware server client here would make these functions
// dynamic and incompatible with unstable_cache/React cache(), and none of
// these reads are per-user anyway (RLS already scopes them to active rows).
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
