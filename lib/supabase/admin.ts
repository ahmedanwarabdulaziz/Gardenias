import { createClient } from '@supabase/supabase-js';
import 'server-only';

// Service-role client: bypasses RLS entirely. Only for privileged,
// server-only operations (migration scripts, admin-user seeding). Never
// import this into anything that could end up in a client bundle, and
// never use it to serve a normal request on a user's behalf.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
