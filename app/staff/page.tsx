import { Box } from '@mui/material';
import Script from 'next/script';
import ServicesHeroSection from '@/components/services/ServicesHeroSection';
import StaffSectionWrapper from '@/components/website/StaffSectionWrapper';
import { getPublicStaffSummaries } from '@/lib/publicSiteData';
import {
  generateBreadcrumbSchema,
  generateMetadata as generateSEOMetadata,
  getOrganizationSchema,
} from '@/lib/seo/utils';
import { SITE_CONFIG } from '@/lib/seo/config';

export async function generateMetadata() {
  return generateSEOMetadata({
    title: 'Our Team - Licensed Practitioners in Milton, ON',
    description:
      'Meet the licensed massage therapists, naturopathic doctors, psychotherapists, and acupuncturists at Gardenias Healthcare Clinic in Milton, Ontario.',
    keywords: [
      'massage therapist Milton',
      'naturopathic doctor Milton',
      'psychotherapist Milton',
      'acupuncturist Milton',
      'healthcare practitioners Milton',
    ],
    url: `${SITE_CONFIG.baseUrl}/staff`,
  });
}

export default async function StaffPage() {
  const staff = await getPublicStaffSummaries();

  const organizationSchema = await getOrganizationSchema();
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: `${SITE_CONFIG.baseUrl}/` },
    { name: 'Our Team', url: `${SITE_CONFIG.baseUrl}/staff` },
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
      <ServicesHeroSection title="Our Staff" heroImage="/images/staaaf.png" />
      <StaffSectionWrapper initialStaff={staff} />
    </Box>
  );
}
