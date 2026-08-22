import { MetadataRoute } from 'next';
import { getPublicServices, getPublicStaff } from '@/lib/publicSiteData';
import { SITE_CONFIG } from '@/lib/seo/config';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_CONFIG.baseUrl;

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/services`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/staff`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/book`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];

  let servicePages: MetadataRoute.Sitemap = [];
  try {
    const services = await getPublicServices();
    servicePages = services
      .filter((service) => service.isActive && (service.slug || service.id))
      .map((service) => ({
        url: `${baseUrl}/services/${service.slug || service.id}`,
        lastModified: new Date(),
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      }));
  } catch (error) {
    console.error('Error generating service sitemap entries:', error);
  }

  let staffPages: MetadataRoute.Sitemap = [];
  try {
    const staff = await getPublicStaff();
    staffPages = staff
      .filter((member) => member.slug || member.id)
      .map((member) => ({
        url: `${baseUrl}/staff/${member.slug || member.id}`,
        lastModified: new Date(),
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      }));
  } catch (error) {
    console.error('Error generating staff sitemap entries:', error);
  }

  return [...staticPages, ...servicePages, ...staffPages];
}
