import { describe, expect, it } from 'vitest';
import { generateBreadcrumbSchema, generateMetadata, generateServiceSchema } from './utils';
import { SITE_CONFIG } from './config';

describe('generateMetadata', () => {
  it('appends the site name to a plain page title', () => {
    const result = generateMetadata({ title: 'Deep Tissue Massage' });
    expect(result.title).toBe(`Deep Tissue Massage | ${SITE_CONFIG.name}`);
  });

  it('does not double-append the site name when the title already includes it', () => {
    const result = generateMetadata({ title: `Deep Tissue Massage | ${SITE_CONFIG.name}` });
    expect(result.title).toBe(`Deep Tissue Massage | ${SITE_CONFIG.name}`);
    expect((result.title as string).match(new RegExp(SITE_CONFIG.name, 'g'))).toHaveLength(1);
  });

  it('falls back to the site default title when none is given', () => {
    const result = generateMetadata({});
    expect(result.title).toBe(SITE_CONFIG.defaultTitle);
  });

  it('sets noindex/nofollow through to the robots meta', () => {
    const result = generateMetadata({ noindex: true, nofollow: true });
    expect(result.robots).toMatchObject({ index: false, follow: false });
  });
});

describe('generateBreadcrumbSchema', () => {
  it('produces an ordered ListItem entry for each crumb', () => {
    const schema = generateBreadcrumbSchema([
      { name: 'Home', url: 'https://example.com/' },
      { name: 'Services', url: 'https://example.com/services' },
    ]);
    expect(schema['@type']).toBe('BreadcrumbList');
    expect(schema.itemListElement).toHaveLength(2);
    expect(schema.itemListElement[0]).toMatchObject({ position: 1, name: 'Home' });
    expect(schema.itemListElement[1]).toMatchObject({ position: 2, name: 'Services' });
  });
});

describe('generateServiceSchema', () => {
  it('maps session durations into schema.org Offer entries', () => {
    const schema = generateServiceSchema({
      name: 'Deep Tissue Massage',
      description: 'A firm massage.',
      url: 'https://example.com/services/deep-tissue',
      offers: [{ price: 120, currency: 'CAD', duration: '60 minutes' }],
    });
    expect(schema['@type']).toBe('Service');
    expect(schema.offers).toHaveLength(1);
    expect(schema.offers?.[0]).toMatchObject({ price: '120', priceCurrency: 'CAD' });
  });
});
