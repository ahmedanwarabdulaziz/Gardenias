'use client';

import { Box, Container, Stack, Typography } from '@mui/material';
import Image from 'next/image';
import Link from 'next/link';
import {
  EnvelopeSimple,
  FacebookLogo,
  InstagramLogo,
  LinkedinLogo,
  MapPin,
  Phone,
  TwitterLogo,
  YoutubeLogo,
} from 'phosphor-react';

export interface WebsiteFooterSocialMediaLink {
  id: string;
  name: string;
  platform: 'Facebook' | 'Instagram' | 'Twitter' | 'LinkedIn' | 'YouTube' | 'TikTok';
  url: string;
  isEnabled: boolean;
  displayOrder: number;
}

interface WebsiteFooterProps {
  socialMediaLinks: WebsiteFooterSocialMediaLink[];
}

const getIconComponent = (platform: WebsiteFooterSocialMediaLink['platform']) => {
  switch (platform) {
    case 'Facebook':
      return FacebookLogo;
    case 'Instagram':
      return InstagramLogo;
    case 'Twitter':
      return TwitterLogo;
    case 'LinkedIn':
      return LinkedinLogo;
    case 'YouTube':
      return YoutubeLogo;
    case 'TikTok':
      return InstagramLogo;
    default:
      return FacebookLogo;
  }
};

export default function WebsiteFooter({ socialMediaLinks }: WebsiteFooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <Box
      component="footer"
      sx={{
        background: 'linear-gradient(135deg, #008d80 0%, #006b5f 100%)',
        color: 'white',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at top right, rgba(255,255,255,0.08) 0%, transparent 50%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Box sx={{ position: 'relative', zIndex: 1, py: { xs: 6, md: 8 } }}>
        <Container maxWidth="lg">
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={{ xs: 4, md: 6 }}
            sx={{ alignItems: 'flex-start' }}
          >
            <Box sx={{ flex: { xs: '1 1 100%', md: '1 1 33.33%' } }}>
              <Box sx={{ mb: 3 }}>
                <Image
                  src="/images/logo.png"
                  alt="Gardenias Healthcare"
                  width={320}
                  height={110}
                  style={{
                    objectFit: 'contain',
                    maxWidth: '100%',
                    height: 'auto',
                    filter: 'brightness(0) invert(1)',
                  }}
                />
              </Box>
              <Typography
                sx={{
                  fontFamily: '"Source Sans Pro", sans-serif',
                  fontSize: '1rem',
                  lineHeight: 1.8,
                  color: 'rgba(255,255,255,0.85)',
                  mb: 4,
                  maxWidth: '400px',
                }}
              >
                Dedicated to providing exceptional healthcare services with compassion, expertise,
                and thoughtful treatment plans.
              </Typography>
              {socialMediaLinks.length > 0 && (
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  {socialMediaLinks.map((social) => {
                    const IconComponent = getIconComponent(social.platform);
                    return (
                      <Box
                        key={social.id}
                        component="a"
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={social.name}
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: '50%',
                          background: 'rgba(255,255,255,0.1)',
                          backdropFilter: 'blur(10px)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.3s ease',
                          border: '1px solid rgba(255,255,255,0.2)',
                          '&:hover': {
                            background: 'rgba(255,255,255,0.95)',
                            transform: 'translateY(-4px)',
                            boxShadow: '0 8px 20px rgba(255,255,255,0.3)',
                            borderColor: 'white',
                            '& svg': {
                              color: '#008d80',
                            },
                          },
                        }}
                      >
                        <IconComponent size={22} weight="fill" color="white" />
                      </Box>
                    );
                  })}
                </Box>
              )}
            </Box>

            <Box sx={{ flex: { xs: '1 1 100%', sm: '1 1 50%', md: '1 1 20.83%' } }}>
              <Typography
                sx={{
                  fontFamily: '"Playfair Display", serif',
                  fontWeight: 700,
                  fontSize: '1.4rem',
                  color: 'white',
                  mb: 3,
                }}
              >
                Quick Links
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {[
                  { label: 'Home', href: '/' },
                  { label: 'About Us', href: '/about' },
                  { label: 'Services', href: '/services' },
                  { label: 'Our Team', href: '/staff' },
                  { label: 'FAQ', href: '/faq' },
                  { label: 'Contact Us', href: '/contact' },
                ].map((link) => (
                  <Link key={link.label} href={link.href} style={{ textDecoration: 'none' }}>
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '1rem',
                        color: 'rgba(255,255,255,0.8)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          color: 'white',
                          pl: 1,
                        },
                      }}
                    >
                      {link.label}
                    </Typography>
                  </Link>
                ))}
              </Box>
            </Box>

            <Box sx={{ flex: { xs: '1 1 100%', sm: '1 1 50%', md: '1 1 20.83%' } }}>
              <Typography
                sx={{
                  fontFamily: '"Playfair Display", serif',
                  fontWeight: 700,
                  fontSize: '1.4rem',
                  color: 'white',
                  mb: 3,
                }}
              >
                Hours
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {[
                  { label: 'Mon - Fri', value: '9:00 AM - 10:00 PM' },
                  { label: 'Saturday', value: '9:00 AM - 5:00 PM' },
                  { label: 'Sunday', value: '9:00 AM - 8:00 PM' },
                ].map((item) => (
                  <Box key={item.label}>
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '1rem',
                        color: 'white',
                        fontWeight: 600,
                        mb: 0.5,
                      }}
                    >
                      {item.label}
                    </Typography>
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.95rem',
                        color: 'rgba(255,255,255,0.7)',
                      }}
                    >
                      {item.value}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>

            <Box sx={{ flex: { xs: '1 1 100%', md: '1 1 25%' } }}>
              <Typography
                sx={{
                  fontFamily: '"Playfair Display", serif',
                  fontWeight: 700,
                  fontSize: '1.4rem',
                  color: 'white',
                  mb: 3,
                }}
              >
                Get in Touch
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                  <Box
                    sx={{
                      minWidth: 40,
                      height: 40,
                      borderRadius: '8px',
                      background: 'rgba(255,255,255,0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Phone size={20} weight="fill" color="white" />
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.85rem',
                        color: 'rgba(255,255,255,0.6)',
                        mb: 0.5,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      Call Us
                    </Typography>
                    <Typography
                      component="a"
                      href="tel:+16473286563"
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '1rem',
                        color: 'white',
                        textDecoration: 'none',
                        fontWeight: 500,
                      }}
                    >
                      +1 (647) 328-6563
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                  <Box
                    sx={{
                      minWidth: 40,
                      height: 40,
                      borderRadius: '8px',
                      background: 'rgba(255,255,255,0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <EnvelopeSimple size={20} weight="fill" color="white" />
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.85rem',
                        color: 'rgba(255,255,255,0.6)',
                        mb: 0.5,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      Email Us
                    </Typography>
                    <Typography
                      component="a"
                      href="mailto:Info@gardenias-healthcare.net"
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.95rem',
                        color: 'white',
                        textDecoration: 'none',
                        fontWeight: 500,
                        wordBreak: 'break-word',
                      }}
                    >
                      Info@gardenias-healthcare.net
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                  <Box
                    sx={{
                      minWidth: 40,
                      height: 40,
                      borderRadius: '8px',
                      background: 'rgba(255,255,255,0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <MapPin size={20} weight="fill" color="white" />
                  </Box>
                  <Box>
                    <Typography
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.85rem',
                        color: 'rgba(255,255,255,0.6)',
                        mb: 0.5,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      Visit Us
                    </Typography>
                    <Typography
                      component="a"
                      href="https://www.google.com/maps/dir/?api=1&destination=348+Bronte+St+South+Unit+12+Milton+ON+L9T+5B6"
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{
                        fontFamily: '"Source Sans Pro", sans-serif',
                        fontSize: '0.95rem',
                        color: 'white',
                        textDecoration: 'none',
                        lineHeight: 1.6,
                        fontWeight: 500,
                      }}
                    >
                      348 Bronte St South, Unit #12
                      <br />
                      Milton, ON L9T 5B6
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Stack>
        </Container>
      </Box>

      <Box
        sx={{
          borderTop: '1px solid rgba(255,255,255,0.1)',
          py: 3,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <Typography
              sx={{
                fontFamily: '"Source Sans Pro", sans-serif',
                fontSize: '0.95rem',
                color: 'rgba(255,255,255,0.7)',
                textAlign: { xs: 'center', md: 'left' },
              }}
            >
              Copyright {currentYear} Gardenias Healthcare Clinic. All rights reserved.
            </Typography>
            <Box sx={{ display: 'flex', gap: 4 }}>
              <Link href="/privacy" style={{ textDecoration: 'none' }}>
                <Typography
                  sx={{
                    fontFamily: '"Source Sans Pro", sans-serif',
                    fontSize: '0.95rem',
                    color: 'rgba(255,255,255,0.7)',
                  }}
                >
                  Privacy Policy
                </Typography>
              </Link>
              <Link href="/terms" style={{ textDecoration: 'none' }}>
                <Typography
                  sx={{
                    fontFamily: '"Source Sans Pro", sans-serif',
                    fontSize: '0.95rem',
                    color: 'rgba(255,255,255,0.7)',
                  }}
                >
                  Terms of Service
                </Typography>
              </Link>
            </Box>
          </Box>
        </Container>
      </Box>
    </Box>
  );
}
