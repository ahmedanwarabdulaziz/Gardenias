'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Box, Button, Container, Typography } from '@mui/material';
import WebsiteHeaderWrapper from '@/components/website/WebsiteHeaderWrapper';
import WebsiteFooter, {
  type WebsiteFooterSocialMediaLink,
} from '@/components/website/WebsiteFooter';
import {
  PublicCategoryData,
  PublicServiceData,
  PublicStaffData,
} from '@/lib/publicSiteData';

interface ConditionalLayoutProps {
  children: React.ReactNode;
  initialCategories: PublicCategoryData[];
  initialServices: PublicServiceData[];
  initialStaff: PublicStaffData[];
  socialMediaLinks: WebsiteFooterSocialMediaLink[];
}

export default function ConditionalLayout({
  children,
  initialCategories,
  initialServices,
  initialStaff,
  socialMediaLinks,
}: ConditionalLayoutProps) {
  const pathname = usePathname();

  const isAdminRoute = pathname?.startsWith('/admin');
  const isContactPage = pathname === '/contact';

  if (isAdminRoute) {
    return <main>{children}</main>;
  }

  return (
    <>
      <WebsiteHeaderWrapper
        initialCategories={initialCategories}
        initialServices={initialServices}
        initialStaff={initialStaff}
      />
      <main>{children}</main>

      {!isContactPage && (
        <Box
          sx={{
            py: { xs: 6, md: 8 },
            bgcolor: '#f8faf9',
            borderTop: '1px solid rgba(0, 141, 128, 0.08)',
          }}
        >
          <Container maxWidth="lg">
            <Box
              sx={{
                p: { xs: 3, md: 5 },
                borderRadius: '24px',
                background: 'linear-gradient(135deg, #ffffff 0%, #eef8f5 100%)',
                border: '1px solid rgba(0, 141, 128, 0.12)',
                boxShadow: '0 18px 50px rgba(0, 141, 128, 0.08)',
                textAlign: 'center',
              }}
            >
              <Typography
                component="h2"
                sx={{
                  fontFamily: '"Playfair Display", serif',
                  fontWeight: 700,
                  fontSize: { xs: '2rem', md: '3rem' },
                  color: '#008d80',
                  mb: 2,
                }}
              >
                Ready to Take the Next Step?
              </Typography>
              <Typography
                sx={{
                  fontFamily: '"Source Sans Pro", sans-serif',
                  fontSize: { xs: '1.05rem', md: '1.2rem' },
                  color: '#5f6f69',
                  maxWidth: '720px',
                  mx: 'auto',
                  mb: 4,
                  lineHeight: 1.7,
                }}
              >
                Book a visit, ask a question, or learn more about the care that fits your goals.
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  justifyContent: 'center',
                  gap: 2,
                }}
              >
                <Button
                  component={Link}
                  href="/book"
                  variant="contained"
                  sx={{
                    bgcolor: '#008d80',
                    color: 'white',
                    textTransform: 'none',
                    fontFamily: '"Source Sans Pro", sans-serif',
                    fontWeight: 700,
                    px: 4,
                    py: 1.5,
                    borderRadius: '999px',
                    '&:hover': {
                      bgcolor: '#007067',
                    },
                  }}
                >
                  Book Appointment
                </Button>
                <Button
                  component={Link}
                  href="/contact"
                  variant="outlined"
                  sx={{
                    color: '#008d80',
                    borderColor: '#008d80',
                    textTransform: 'none',
                    fontFamily: '"Source Sans Pro", sans-serif',
                    fontWeight: 700,
                    px: 4,
                    py: 1.5,
                    borderRadius: '999px',
                    '&:hover': {
                      borderColor: '#007067',
                      color: '#007067',
                      bgcolor: 'rgba(0, 141, 128, 0.04)',
                    },
                  }}
                >
                  Contact the Clinic
                </Button>
              </Box>
            </Box>
          </Container>
        </Box>
      )}

      <WebsiteFooter socialMediaLinks={socialMediaLinks} />
    </>
  );
}
