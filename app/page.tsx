import { Box } from '@mui/material';
import Script from 'next/script';
import HeroSection from '@/components/website/HeroSection';
import HomePageContent from '@/components/website/HomePageContent';
import {
  generateBreadcrumbSchema,
  generateMetadata as generateSEOMetadata,
  getOrganizationSchema,
} from '@/lib/seo/utils';
import { getHomePageData } from '@/lib/publicSiteData';

export const revalidate = 60;

export async function generateMetadata() {
  return generateSEOMetadata({
    title: 'Home - Professional Healthcare Services in Milton, ON',
    description:
      'Gardenias Healthcare offers professional medical services including massage therapy, reflexology, naturopathic medicine, and more. Expert practitioners in Milton, Ontario.',
    keywords: [
      'healthcare Milton',
      'massage therapy Milton',
      'reflexology Milton',
      'naturopathic medicine',
      'healthcare clinic Milton Ontario',
    ],
    url: 'https://www.gardenias-healthcare.net/',
  });
}

export default async function HomePage() {
  const { categories, services, staff } = await getHomePageData();

  const organizationSchema = await getOrganizationSchema();
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: 'https://www.gardenias-healthcare.net/' },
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

      <Box>
        <HeroSection />
        <HomePageContent
          initialCategories={categories}
          initialServices={services}
          initialStaff={staff}
        />
      </Box>
    </>
  );
}
