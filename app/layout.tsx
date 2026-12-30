import type { Metadata } from 'next';
import ThemeProvider from '@/components/ThemeProvider';
import Analytics from '@/components/shared/Analytics';
import ConditionalLayout from '@/components/shared/ConditionalLayout';
import {
  getPublicFooterData,
  getPublicNavigationData,
  type PublicCategoryData,
  type PublicServiceData,
  type PublicSocialMediaLink,
  type PublicStaffData,
} from '@/lib/publicSiteData';
import { SITE_CONFIG } from '@/lib/seo/config';
import '@/styles/globals.css';
import '@/styles/accessibility.css';

export const metadata: Metadata = {
  title: 'Gardenias Healthcare - Professional Medical Services',
  description:
    'Professional healthcare services with modern medical facilities. Expert doctors, advanced treatments, and compassionate care for all your medical needs.',
  keywords:
    'healthcare, medical, doctor, hospital, clinic, medical treatment, healthcare provider, medical consultation, emergency care, specialized medicine',
  metadataBase: new URL(SITE_CONFIG.baseUrl),
  openGraph: {
    type: 'website',
    locale: 'en_CA',
    url: SITE_CONFIG.baseUrl,
    siteName: SITE_CONFIG.name,
    title: 'Gardenias Healthcare - Professional Medical Services',
    description:
      'Professional healthcare services with modern medical facilities. Expert doctors, advanced treatments, and compassionate care for all your medical needs.',
    images: [
      {
        url: SITE_CONFIG.defaultImage,
        width: 1200,
        height: 630,
        alt: 'Gardenias Healthcare Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gardenias Healthcare - Professional Medical Services',
    description:
      'Professional healthcare services with modern medical facilities. Expert doctors, advanced treatments, and compassionate care for all your medical needs.',
    images: [SITE_CONFIG.defaultImage],
  },
  icons: {
    icon: [
      {
        url: '/images/logoo.png',
        type: 'image/png',
        sizes: '512x512',
        rel: 'icon',
      },
      {
        url: '/images/logoo.png',
        type: 'image/png',
        sizes: '192x192',
        rel: 'icon',
      },
      {
        url: '/images/logoo.png',
        type: 'image/png',
        sizes: '32x32',
        rel: 'icon',
      },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: [
      {
        url: '/images/logoo.png',
        type: 'image/png',
        sizes: '180x180',
      },
    ],
    shortcut: [{ url: '/images/logoo.png', type: 'image/png' }],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let categories: PublicCategoryData[] = [];
  let services: PublicServiceData[] = [];
  let staff: PublicStaffData[] = [];
  let socialMediaLinks: PublicSocialMediaLink[] = [];

  try {
    const [navData, footerData] = await Promise.all([
      getPublicNavigationData(),
      getPublicFooterData(),
    ]);

    categories = navData.categories || [];
    services = navData.services || [];
    staff = navData.staff || [];
    socialMediaLinks = footerData.socialMediaLinks || [];
  } catch (error) {
    console.error('Error fetching public layout data:', error);
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" type="image/png" href="/images/logoo.png" />
        <meta name="theme-color" content="#008d80" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700;800&family=Source+Sans+Pro:wght@300;400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning={true}
        style={{ fontFamily: '"Source Sans Pro", sans-serif' }}
      >
        <ThemeProvider>
          <ConditionalLayout
            initialCategories={categories}
            initialServices={services}
            initialStaff={staff}
            socialMediaLinks={socialMediaLinks}
          >
            {children}
          </ConditionalLayout>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
