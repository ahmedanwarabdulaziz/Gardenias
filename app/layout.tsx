import type { Metadata } from 'next';
import { Playfair_Display, Source_Sans_3 } from 'next/font/google';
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

// Fonts are served from our own site so no outside stylesheet delays the page.
const playfair = Playfair_Display({ subsets: ['latin'], display: 'swap' });
const sourceSans = Source_Sans_3({ subsets: ['latin'], display: 'swap' });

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
      </head>
      <body
        className={`${playfair.className} ${sourceSans.className}`}
        suppressHydrationWarning={true}
        style={{ fontFamily: '"Source Sans 3", sans-serif' }}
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
