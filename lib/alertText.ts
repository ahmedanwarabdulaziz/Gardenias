// Pure helpers for failure alerts: strip personal details and limit repeats.

export function redact(text: string): string {
  return text
    .replace(/\?[^\s"')]*/g, '') // query strings can carry tokens and emails
    .replace(/[^\s@"'<>]+@[^\s@"'<>]+\.[a-z]{2,}/gi, '[email]')
    .replace(/\+?\d[\d ().-]{7,}\d/g, '[number]')
    .replace(/\b(?=[\w-]*\d)[\w-]{24,}\b/g, '[id]')
    .slice(0, 1500);
}

const REPEAT_AFTER = 30 * 60_000;
const HOURLY_LIMIT = 20;

/** Remembers what was sent, so one fault does not flood the inbox. */
export function createThrottle(now: () => number = Date.now) {
  const seen = new Map<string, number>();
  let sent: number[] = [];
  return (key: string): boolean => {
    const time = now();
    const normal = key.replace(/\d+/g, '0');
    sent = sent.filter((t) => time - t < 60 * 60_000);
    const last = seen.get(normal);
    if (sent.length >= HOURLY_LIMIT || (last !== undefined && time - last < REPEAT_AFTER)) return false;
    seen.set(normal, time);
    sent.push(time);
    return true;
  };
}
