import { describe, expect, it } from 'vitest';
import { parseContact } from './contact';

const good = { name: 'Sam', email: 'sam@example.com', phone: '', subject: 'Insurance', message: 'Hello\nthere' };

describe('parseContact', () => {
  it('accepts a normal message and keeps its line breaks', () => {
    expect(parseContact(good)?.message).toBe('Hello\nthere');
  });
  it('rejects missing, unknown or oversized values', () => {
    expect(parseContact(null)).toBeNull();
    expect(parseContact({ ...good, email: 'sam' })).toBeNull();
    expect(parseContact({ ...good, subject: 'Other' })).toBeNull();
    expect(parseContact({ ...good, message: 'x'.repeat(5001) })).toBeNull();
  });
  it('does not let a name add email headers', () => {
    expect(parseContact({ ...good, name: 'Sam\r\nBcc: a@b.com' })?.name).toBe('Sam Bcc: a@b.com');
  });
});
