/** A "next" address from a link, but only if it stays on this website. */
export const safeNext = (next: string | null, fallback = '/account') =>
  next && /^\/(?![/\\])/.test(next) ? next : fallback;
