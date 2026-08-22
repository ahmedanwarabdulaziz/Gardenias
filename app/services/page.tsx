import { Box } from '@mui/material';
import Script from 'next/script';
import ServicesHeroSection from '@/components/services/ServicesHeroSection';
import ServicesSection from '@/components/website/ServicesSection';
import { getPublicCategories, getPublicServiceSummaries } from '@/lib/publicSiteData';
import {
  generateBreadcrumbSchema,
  generateMetadata as generateSEOMetadata,
  getOrganizationSchema,
} from '@/lib/seo/utils';
import { SITE_CONFIG } from '@/lib/seo/config';

export async function generateMetadata() {
  return generateSEOMetadata({
    title: 'Our Services - Massage, Naturopathy, Acupuncture & More',
    description:
      'Browse all treatments at Gardenias Healthcare Clinic in Milton, ON — massage therapy, naturopathic medicine, psychotherapy, acupuncture, osteopathy, and reflexology.',
    keywords: [
      'healthcare services Milton',
      'massage therapy Milton',
      'naturopathic medicine Milton',
      'acupuncture Milton',
      'osteopathy Milton',
      'reflexology Milton',
    ],
    url: `${SITE_CONFIG.baseUrl}/services`,
  });
}

export default async function ServicesPage() {
  const [categories, services] = await Promise.all([
    getPublicCategories(),
    getPublicServiceSummaries(),
  ]);

  const organizationSchema = await getOrganizationSchema();
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: `${SITE_CONFIG.baseUrl}/` },
    { name: 'Services', url: `${SITE_CONFIG.baseUrl}/services` },
  ]);

  return (
    <Box>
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
      <ServicesHeroSection title="Our Services" heroImage="/images/Oyeservices.png" />
      <ServicesSection initialCategories={categories} initialServices={services} />
    </Box>
  );
}
