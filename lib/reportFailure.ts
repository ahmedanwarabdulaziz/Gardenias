/** Tells the server that something failed in a visitor's browser. */
export function reportFailure(what: string, reason: unknown): void {
  if (typeof window === 'undefined' || !window.location.hostname.endsWith('gardenias-healthcare.net')) return;
  const body = JSON.stringify({
    what,
    reason: reason instanceof Error ? reason.message : String(reason),
    page: window.location.pathname,
  });
  // keepalive: still sent if the visitor is being redirected away.
  void fetch('/api/alert', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body })
    .catch(() => {});
}
