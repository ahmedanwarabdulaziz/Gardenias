'use client';

import { Box, Button, Card, CardContent, Container, Typography } from '@mui/material';
import Image from 'next/image';
import Link from 'next/link';
import { Calendar } from 'phosphor-react';
import AboutHeroSection from '@/components/about/AboutHeroSection';
import StaffSectionWrapper from '@/components/website/StaffSectionWrapper';
import { type PublicStaffData } from '@/lib/publicSiteData';

// Full width on phones, half of the 1200px container on wider screens.
const PHOTO_SIZES = '(min-width: 900px) 560px, 100vw';

interface AboutPageContentProps {
  initialStaff: PublicStaffData[];
}

export default function AboutPageContent({ initialStaff }: AboutPageContentProps) {
  return (
    <Box>
      <AboutHeroSection
        title="Healing Begins with Understanding"
        subtitle="At Gardenias Healthcare Clinic, we believe healing is not just about treatment - it is about understanding the whole person. Our mission is to help you achieve lasting wellness through personalized care, evidence-based therapies, and genuine human connection."
        heroImage="/images/About%20us.png"
      />

      <Box sx={{ py: { xs: 6, md: 10 }, bgcolor: 'white' }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: 3, md: 6 }, alignItems: 'center' }}>
            <Box sx={{ flex: 1, width: '100%' }}>
              <Typography component="h2" sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: { xs: '2.5rem', md: '3.5rem' }, color: '#008d80', mb: 4 }}>
                Our Story
              </Typography>
              <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: { xs: '1rem', md: '1.2rem' }, color: '#666', lineHeight: 1.8, mb: 3 }}>
                Founded with the vision of making high-quality healthcare both personal and accessible, Gardenias Healthcare Clinic brings together a team of experienced practitioners dedicated to improving your physical and emotional well-being.
              </Typography>
              <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: { xs: '1rem', md: '1.2rem' }, color: '#666', lineHeight: 1.8 }}>
                From pain management to preventive care, we combine the science of modern healthcare with the art of compassionate treatment. Every session, every recommendation, and every conversation is designed to help you feel heard, supported, and empowered to take control of your health.
              </Typography>
            </Box>
            <Box sx={{ flex: 1, width: '100%' }}>
              <Box sx={{ position: 'relative', width: '100%', height: { xs: '300px', md: '400px' }, borderRadius: '16px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
                <Box component={Image} src="/images/A001.png" alt="Gardenias Healthcare Clinic practitioners providing personalized care" fill sizes={PHOTO_SIZES} sx={{ objectFit: 'cover' }} />
              </Box>
            </Box>
          </Box>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 10 }, bgcolor: '#f8faf9' }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: 3, md: 6 }, alignItems: 'center' }}>
            <Box sx={{ flex: 1, width: '100%' }}>
              <Box sx={{ position: 'relative', width: '100%', height: { xs: '300px', md: '400px' }, borderRadius: '16px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
                <Box component={Image} src="/images/A001.png" alt="Collaborative, multidisciplinary care at Gardenias Healthcare Clinic" fill sizes={PHOTO_SIZES} sx={{ objectFit: 'cover' }} />
              </Box>
            </Box>
            <Box sx={{ flex: 1, width: '100%' }}>
              <Typography component="h2" sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: { xs: '2.5rem', md: '3.5rem' }, color: '#008d80', mb: 4 }}>
                Our Approach
              </Typography>
              <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: { xs: '1rem', md: '1.2rem' }, color: '#666', lineHeight: 1.8, mb: 3 }}>
                We see health as a partnership. At Gardenias, your journey begins with listening - understanding your needs, lifestyle, and goals before recommending any treatment.
              </Typography>
              <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: { xs: '1rem', md: '1.2rem' }, color: '#666', lineHeight: 1.8 }}>
                Our team collaborates across multiple disciplines - including Massage Therapy, Reflexology, Psychotherapy, Naturopathic Medicine, and Osteopathy - ensuring every plan is complete, coordinated, and focused on your long-term recovery.
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 10 }, bgcolor: 'white' }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: 3, md: 6 }, alignItems: 'center' }}>
            <Box sx={{ flex: 1, width: '100%' }}>
              <Typography component="h2" sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: { xs: '2.5rem', md: '3.5rem' }, color: '#008d80', mb: 4 }}>
                Our Philosophy
              </Typography>
              <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: { xs: '1rem', md: '1.2rem' }, color: '#666', lineHeight: 1.8, mb: 3 }}>
                Healing at Gardenias is more than symptom relief.
              </Typography>
              <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: { xs: '1rem', md: '1.2rem' }, color: '#666', lineHeight: 1.8, mb: 3 }}>
                We address the root cause of discomfort, restore balance to body and mind, and help you build sustainable habits that support lifelong wellness.
              </Typography>
              <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: { xs: '1rem', md: '1.2rem' }, color: '#666', lineHeight: 1.8 }}>
                Whether your goal is to move with ease, feel emotionally stronger, or simply live with more energy - we are here to guide you every step of the way.
              </Typography>
            </Box>
            <Box sx={{ flex: 1, width: '100%' }}>
              <Box sx={{ position: 'relative', width: '100%', height: { xs: '300px', md: '400px' }, borderRadius: '16px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
                <Box component={Image} src="/images/A003.png" alt="Our Philosophy" fill sizes={PHOTO_SIZES} sx={{ objectFit: 'cover' }} />
              </Box>
            </Box>
          </Box>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 10 }, bgcolor: '#f8faf9' }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: 3, md: 6 }, alignItems: 'center' }}>
            <Box sx={{ flex: 1, width: '100%' }}>
              <Box sx={{ position: 'relative', width: '100%', height: { xs: '300px', md: '400px' }, borderRadius: '16px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
                <Box component={Image} src="/images/A002.png" alt="Our Team" fill sizes={PHOTO_SIZES} sx={{ objectFit: 'cover' }} />
              </Box>
            </Box>
            <Box sx={{ flex: 1, width: '100%' }}>
              <Typography component="h2" sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: { xs: '2.5rem', md: '3.5rem' }, color: '#008d80', mb: 4 }}>
                Our Team
              </Typography>
              <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: { xs: '1rem', md: '1.2rem' }, color: '#666', lineHeight: 1.8 }}>
                Our practitioners are licensed, experienced, and deeply passionate about what they do. Each brings unique expertise - from manual therapy and acupuncture to emotional and nutritional health - united by one goal: helping you heal safely and naturally.
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>

      <StaffSectionWrapper initialStaff={initialStaff} />

      <Box sx={{ py: { xs: 6, md: 10 }, bgcolor: 'white' }}>
        <Container maxWidth="lg">
          <Typography component="h2" sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: { xs: '2.5rem', md: '3.5rem' }, color: '#008d80', mb: 6, textAlign: 'center' }}>
            Why Choose Gardenias Healthcare
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 4 }}>
            {[
              ['Integrated Care', 'Collaborative, multidisciplinary approach for faster, lasting results.'],
              ['Personalized Treatment', 'Every plan is customized to your unique goals and health history.'],
              ['Evidence-Based Practice', 'Safe, professional therapies supported by clinical experience.'],
              ['Compassionate Environment', 'Modern, calming clinic designed for your comfort and trust.'],
            ].map(([title, body]) => (
              <Card key={title} sx={{ p: 3, borderRadius: '16px', border: '2px solid #008d8020', transition: 'all 0.3s ease', '&:hover': { borderColor: '#008d80', boxShadow: '0 12px 32px rgba(0,141,128,0.2)', transform: 'translateY(-8px)' } }}>
                <CardContent>
                  <Typography sx={{ fontFamily: '"Playfair Display", serif', fontSize: '1.8rem', fontWeight: 700, color: '#008d80', mb: 2 }}>
                    {title}
                  </Typography>
                  <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: '1.1rem', color: '#666', lineHeight: 1.7 }}>
                    {body}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 8, md: 12 }, bgcolor: '#008d80', position: 'relative', overflow: 'hidden', '&::before': { content: '""', position: 'absolute', inset: 0, background: 'radial-gradient(circle at top right, rgba(255,255,255,0.1) 0%, transparent 50%)', pointerEvents: 'none' } }}>
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ textAlign: 'center' }}>
            <Typography component="h2" sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: { xs: '2.5rem', md: '3.5rem' }, color: 'white', mb: 3 }}>
              Your Wellness Journey Starts Here
            </Typography>
            <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontSize: { xs: '1.1rem', md: '1.3rem' }, color: 'rgba(255,255,255,0.95)', lineHeight: 1.8, maxWidth: '800px', mx: 'auto', mb: 5 }}>
              Better health begins with a single step - and we are here to walk that journey with you. Whether you are managing pain, recovering from an injury, or focusing on preventive care, our team is ready to help.
            </Typography>
            <Button component={Link} href="/contact" variant="contained" size="large" startIcon={<Calendar size={24} weight="fill" />} sx={{ bgcolor: 'white', color: '#008d80', px: 5, py: 2, borderRadius: '50px', fontFamily: '"Source Sans Pro", sans-serif', fontWeight: 700, fontSize: '1.2rem', textTransform: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.2)', transition: 'all 0.3s ease', '&:hover': { bgcolor: 'rgba(255,255,255,0.95)', transform: 'translateY(-4px)', boxShadow: '0 12px 32px rgba(0,0,0,0.3)' } }}>
              Book Your Appointment
            </Button>
          </Box>
        </Container>
      </Box>
    </Box>
  );
}
