import Script from 'next/script';
import FAQPageContent from '@/components/faq/FAQPageContent';
import { getPublicCategories, getPublicServices } from '@/lib/publicSiteData';
import { SITE_CONFIG } from '@/lib/seo/config';
import {
  generateBreadcrumbSchema,
  generateMetadata as generateSEOMetadata,
  getOrganizationSchema,
} from '@/lib/seo/utils';

export async function generateMetadata() {
  return generateSEOMetadata({
    title: 'Frequently Asked Questions',
    description:
      'Answers about booking, cancellation policy, insurance coverage, and what to expect at Gardenias Healthcare Clinic in Milton, Ontario.',
    keywords: ['FAQ', 'Gardenias Healthcare', 'Milton', 'Ontario', 'booking policy', 'cancellation policy'],
    url: `${SITE_CONFIG.baseUrl}/faq`,
  });
}

export default async function FAQPage() {
  const [categories, services, organizationSchema] = await Promise.all([
    getPublicCategories(),
    getPublicServices(),
    getOrganizationSchema(),
  ]);

  const servicesByCategory = new Map<string, typeof services>();
  for (const service of services) {
    const list = servicesByCategory.get(service.categoryId) || [];
    list.push(service);
    servicesByCategory.set(service.categoryId, list);
  }

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: `${SITE_CONFIG.baseUrl}/` },
    { name: 'FAQ', url: `${SITE_CONFIG.baseUrl}/faq` },
  ]);

  return (
    <>
      <Script
        id="organization-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <Script
        id="breadcrumb-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <FAQPageContent categories={categories} servicesByCategory={servicesByCategory} />
    </>
  );
}
