import { describe, expect, it } from 'vitest';
import { extractSquareError } from './square';

describe('extractSquareError', () => {
  it('maps a 429 statusCode to a friendly rate-limit message regardless of body', () => {
    const result = extractSquareError({ statusCode: 429, body: { errors: [{ detail: 'ignored' }] } }, 'fallback');
    expect(result.status).toBe(429);
    expect(result.message).toMatch(/try again/i);
  });

  it('extracts and joins Square body error details when present', () => {
    const result = extractSquareError(
      { statusCode: 400, body: { errors: [{ detail: 'Card declined' }, { detail: 'Insufficient funds' }] } },
      'fallback'
    );
    expect(result.status).toBe(400);
    expect(result.message).toBe('Card declined, Insufficient funds');
  });

  it('falls back to the Error message when there is no usable body detail', () => {
    const result = extractSquareError(new Error('network timeout'), 'fallback');
    expect(result.message).toBe('network timeout');
    expect(result.status).toBe(500);
  });

  it('uses the fallback message for completely unrecognized error shapes', () => {
    const result = extractSquareError('a plain string is not an Error', 'fallback message');
    expect(result.message).toBe('fallback message');
    expect(result.status).toBe(500);
  });

  it('ignores an empty errors array in body and falls through to Error handling', () => {
    class SquareLikeError extends Error {
      body = { errors: [] };
    }
    const result = extractSquareError(new SquareLikeError('empty body errors'), 'fallback');
    expect(result.message).toBe('empty body errors');
  });
});
