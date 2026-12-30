import { describe, expect, it } from 'vitest';
import { createThrottle, redact } from './alertText';

describe('redact', () => {
  it('removes emails, phone numbers, tokens and query strings', () => {
    const out = redact('Bad sam@example.com +1 (647) 328-6563 at /x?token=abc key sq0idp-A1b2C3d4E5f6G7h8I9j0K1');
    expect(out).not.toMatch(/sam@|328|token=|A1b2C3/);
  });
  it('keeps the reason readable', () => {
    expect(redact('Square API error: SLOT_UNAVAILABLE (400)')).toBe('Square API error: SLOT_UNAVAILABLE (400)');
  });
});

describe('createThrottle', () => {
  it('sends a repeated fault once per half hour and caps the hour', () => {
    let time = 0;
    const allow = createThrottle(() => time);
    expect(allow('boom 1')).toBe(true);
    expect(allow('boom 2')).toBe(false);
    time = 31 * 60_000;
    expect(allow('boom 3')).toBe(true);
    const results = Array.from({ length: 30 }, (_, i) => allow(`other ${'x'.repeat(i + 1)}`));
    expect(results.filter(Boolean).length).toBeLessThan(20);
  });
});
