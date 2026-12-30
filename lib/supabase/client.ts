import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr';
import { applyRemember, SESSION_ONLY_COOKIE } from './remember';

const readCookies = () =>
  typeof document === 'undefined'
    ? []
    : parseCookieHeader(document.cookie).map(({ name, value }) => ({ name, value: value ?? '' }));

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: readCookies,
        setAll(cookiesToSet) {
          if (typeof document === 'undefined') return;
          const sessionOnly = readCookies().some((c) => c.name === SESSION_ONLY_COOKIE);
          cookiesToSet.forEach(({ name, value, options }) => {
            document.cookie = serializeCookieHeader(name, value, applyRemember(sessionOnly, value, options));
          });
        },
      },
    }
  );
}
