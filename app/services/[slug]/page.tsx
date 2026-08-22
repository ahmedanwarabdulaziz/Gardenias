import { cache } from 'react';
import { Box } from '@mui/material';
import { notFound } from 'next/navigation';
import Script from 'next/script';
import ServiceAboutSection from '@/components/services/ServiceAboutSection';
import ServiceBookingNotes from '@/components/services/ServiceBookingNotes';
import ServiceContraindicationsSection from '@/components/services/ServiceContraindicationsSection';
import ServiceHeroSection from '@/components/services/ServiceHeroSection';
import ServiceInfoCards from '@/components/services/ServiceInfoCards';
import ServicePolicySection from '@/components/services/ServicePolicySection';
import ServiceSessionExperience from '@/components/services/ServiceSessionExperience';
import {
  getPublicCategories,
  getPublicServiceSummaries,
  getPublicStaffSummaries,
  getServiceBySlug,
} from '@/lib/publicSiteData';
import { SITE_CONFIG } from '@/lib/seo/config';
import {
  generateBreadcrumbSchema,
  generateMetadata as generateSEOMetadata,
  generateServiceSchema,
  getOrganizationSchema,
} from '@/lib/seo/utils';

interface ServicePageProps {
  params: Promise<{
    slug: string;
  }>;
}

const getServicePageData = cache(async (slug: string) => {
  const [service, categories, allStaff] = await Promise.all([
    getServiceBySlug(slug),
    getPublicCategories(),
    getPublicStaffSummaries(),
  ]);

  if (!service) {
    return null;
  }

  const category = categories.find((item) => item.id === service.categoryId);
  const practitioners = allStaff.filter((member) => service.practitioners?.includes(member.id));

  return { service, category, practitioners };
});

export async function generateMetadata({ params }: ServicePageProps) {
  const { slug } = await params;
  const pageData = await getServicePageData(slug);

  if (!pageData) {
    return generateSEOMetadata();
  }

  const { service, category } = pageData;
  const title = service.seoTitle || `${service.name} | ${category?.name || 'Service'} | Gardenias Healthcare`;
  const description = service.seoDescription || service.shortDescription;
  const keywords = service.keywords || [service.name, category?.name || '', 'Milton', 'Ontario'];
  const url = `${SITE_CONFIG.baseUrl}/services/${slug}`;
  const image = service.heroImage || SITE_CONFIG.defaultImage || `${SITE_CONFIG.baseUrl}/images/logoo.png`;

  return generateSEOMetadata({
    title,
    description,
    keywords,
    url,
    image,
    type: 'website',
  });
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;
  const pageData = await getServicePageData(slug);

  if (!pageData) {
    notFound();
  }

  const { service, category, practitioners } = pageData;
  const serviceUrl = `${SITE_CONFIG.baseUrl}/services/${slug}`;
  const serviceSchema = generateServiceSchema({
    name: service.name,
    description: service.fullDescription || service.shortDescription,
    url: serviceUrl,
    image: service.heroImage,
    category: category?.name,
    offers: service.sessionDurations?.map((session) => ({
      price: session.price,
      currency: 'CAD',
      duration: `${session.duration} minutes`,
    })),
  });

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Home', url: `${SITE_CONFIG.baseUrl}/` },
    { name: 'Services', url: `${SITE_CONFIG.baseUrl}/services` },
    {
      name: category?.name || 'Services',
      url: category?.slug
        ? `${SITE_CONFIG.baseUrl}/services?category=${category.slug}`
        : `${SITE_CONFIG.baseUrl}/services`,
    },
    { name: service.name, url: serviceUrl },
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
        id="service-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />
      <Script
        id="breadcrumb-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <Box>
        <ServiceHeroSection
          title={service.name}
          shortDescription={service.shortDescription}
          heroImage={service.heroImage}
          categoryName={category?.name}
          sessionDurations={service.sessionDurations}
          slug={service.slug}
        />
        <ServiceAboutSection
          serviceName={service.name}
          fullDescription={service.fullDescription}
        />
        <ServiceSessionExperience
          serviceName={service.name}
          firstVisitOverview={service.firstVisitOverview || ''}
          whatToWear={service.whatToWear || []}
          aftercareAdvice={service.aftercareAdvice || []}
          image={service.galleryImages?.[0] || service.heroImage}
        />
        <ServiceInfoCards
          whoItsFor={service.whoItsFor || []}
          commonConditions={service.commonConditions || []}
          expectedBenefits={service.expectedBenefits || []}
        />
        <ServiceContraindicationsSection
          contraindications={service.contraindications || []}
          whenToSeeDoctor={service.whenToSeeDoctor}
        />
        <ServicePolicySection
          insuranceCoverage={service.insuranceCoverage}
          insuranceNotes={service.insuranceNotes}
          directBilling={service.directBilling}
          cancellationPolicy={service.cancellationPolicy}
        />
        <ServiceBookingNotes
          preBookingNote={service.preBookingNote}
          postBookingInstructions={service.postBookingInstructions}
          practitioners={practitioners}
        />
      </Box>
    </>
  );
}

export async function generateStaticParams() {
  const services = await getPublicServiceSummaries();

  return services.map((service) => ({
    slug: service.slug || service.id,
  }));
}
