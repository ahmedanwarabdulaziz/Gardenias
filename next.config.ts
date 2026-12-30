import type { NextConfig } from "next";

// Addresses from the old Wix site. Temporary (permanent: false) where the new
// site has no matching page yet.
const moved = (source: string, destination: string, permanent = true) => ({
  source,
  destination,
  permanent,
});

const nextConfig: NextConfig = {
  async redirects() {
    return [
      moved('/home', '/'),
      moved('/about-1', '/about'),
      moved('/contact-5', '/contact'),
      moved('/book-online', '/book'),
      moved('/privacy-policy', '/privacy'),
      moved('/service-page/:slug', '/services/:slug'),
      moved('/blank', '/services', false),
      moved('/webinar-registration', '/', false),
      moved('/blog', '/', false),
      moved('/post/:slug*', '/', false),
      moved('/profile/:path*', '/staff', false),
      moved('/acupuncture', '/services', false),
      moved('/1-acupuncturist-facial-rejuvenation-acup', '/services', false),
    ];
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'imagedelivery.net',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'pub-*.r2.dev',
        port: '',
        pathname: '/**',
      },
    ],
    qualities: [75, 80, 85, 90, 95, 100],
  },
};

export default nextConfig;
