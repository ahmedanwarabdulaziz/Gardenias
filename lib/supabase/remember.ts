// "Remember me" on the sign-in page. Supabase cookies normally last for months;
// when the customer unticks the box they are kept only until the browser closes.
export const SESSION_ONLY_COOKIE = 'gh_session_only';

type CookieOptions = { maxAge?: number; expires?: Date; [key: string]: unknown };

export function applyRemember<T extends CookieOptions>(sessionOnly: boolean, value: string, options: T): T {
  // An empty value means the cookie is being removed: leave that alone.
  if (!sessionOnly || !value) return options;
  const kept = { ...options };
  delete kept.maxAge;
  delete kept.expires;
  return kept;
}

/** Call in the browser just before signing in. */
export function setRememberMe(remember: boolean) {
  document.cookie = remember
    ? `${SESSION_ONLY_COOKIE}=; path=/; max-age=0; samesite=lax`
    : `${SESSION_ONLY_COOKIE}=1; path=/; samesite=lax`;
}
