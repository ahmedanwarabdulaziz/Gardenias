import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { applyRemember, SESSION_ONLY_COOKIE } from './remember';

// Server Components / Route Handlers: respects the signed-in user's session,
// so RLS policies (is_admin(), profile ownership, etc.) apply exactly as
// they would for that user in the browser.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, applyRemember(cookieStore.has(SESSION_ONLY_COOKIE), value, options))
            );
          } catch {
            // Called from a Server Component render — safe to ignore since
            // middleware is responsible for refreshing the session cookie.
          }
        },
      },
    }
  );
}
