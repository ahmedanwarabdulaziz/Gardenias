import { describe, expect, it } from 'vitest';
import { suggestEmail } from './emailTypo';

describe('suggestEmail', () => {
  it('suggests the usual domain for a typo', () => {
    expect(suggestEmail('sam@gmial.com')).toBe('sam@gmail.com');
  });
  it('leaves correct and unusual addresses alone', () => {
    expect(suggestEmail('sam@gmail.com')).toBeNull();
    expect(suggestEmail('sam@gardenias-healthcare.net')).toBeNull();
    expect(suggestEmail('sam')).toBeNull();
  });
});
