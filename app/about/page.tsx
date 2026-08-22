import Script from 'next/script';
import AboutPageContent from '@/components/about/AboutPageContent';
import { getPublicStaffSummaries } from '@/lib/publicSiteData';
import { SITE_CONFIG } from '@/lib/seo/config';
import {
  generateBreadcrumbSchema,
  generateMetadata as generateSEOMetadata,
  getOrganizationSchema,
} from '@/lib/seo/utils';

export async function generateMetadata() {
  return generateSEOMetadata({
    title: 'About Us - Gardenias Healthcare Clinic',
    description:
      'Learn about Gardenias Healthcare Clinic in Milton, Ontario. Our mission is to help you achieve lasting wellness through personalized care, evidence-based therapies, and genuine human connection.',
    keywords: [
      'about Gardenias Healthcare',
      'healthcare clinic Milton',
      'Milton healthcare',
      'medical clinic Milton Ontario',
    ],
    url: 'https://www.gardenias-healthcare.net/about',
  });
}

export default async function AboutPage() {
  const staff = await getPublicStaffSummaries();
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: `${SITE_CONFIG.baseUrl}/` },
    { name: 'About Us', url: `${SITE_CONFIG.baseUrl}/about` },
  ]);
  const organizationSchema = await getOrganizationSchema();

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
      <AboutPageContent initialStaff={staff} />
    </>
  );
}
