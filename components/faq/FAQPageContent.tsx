'use client';

import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Box,
  Chip,
  Container,
  Typography,
} from '@mui/material';
import { CaretDown } from 'phosphor-react';
import Link from 'next/link';
import type { PublicCategoryData, PublicServiceData } from '@/lib/publicSiteData';

interface GeneralFAQ {
  question: string;
  answer: React.ReactNode;
}

const GENERAL_FAQS: GeneralFAQ[] = [
  {
    question: 'Do I need to create an account to book an appointment?',
    answer:
      'No — you can book as a guest. Creating an account is optional and simply lets you see your booking history and rebook a past service faster next time.',
  },
  {
    question: 'Is a credit card required to book?',
    answer:
      "Yes. A card is required to hold your spot when you book online, but you won't be charged at booking — it's stored securely and only charged if you no-show or per our cancellation policy.",
  },
  {
    question: 'What is your cancellation policy?',
    answer: (
      <>
        Cancellation terms are shown during booking for the specific service you choose. General details are also
        available in our{' '}
        <Link href="/terms" style={{ color: '#008d80' }}>
          Terms &amp; Conditions
        </Link>
        , or you can contact us directly with any questions before booking.
      </>
    ),
  },
  {
    question: 'What are your clinic hours?',
    answer: 'Monday–Friday: 9:00 AM – 10:00 PM · Saturday: 9:00 AM – 5:00 PM · Sunday: 9:00 AM – 8:00 PM.',
  },
  {
    question: 'Do you offer direct billing or insurance coverage?',
    answer:
      "Coverage and direct billing vary by service and by your insurance provider. Check the specific service's page for details, or contact us and we'll help confirm before you book.",
  },
  {
    question: 'Can I choose a specific practitioner?',
    answer:
      "Yes. When you book, you can select a specific practitioner or choose \"Any Available\" for the earliest opening.",
  },
];

interface FAQPageContentProps {
  categories: PublicCategoryData[];
  servicesByCategory: Map<string, PublicServiceData[]>;
}

export default function FAQPageContent({ categories, servicesByCategory }: FAQPageContentProps) {
  return (
    <Box sx={{ bgcolor: '#f8faf9', minHeight: '100vh', py: { xs: 6, md: 10 } }}>
      <Container maxWidth="md">
        <Typography
          component="h1"
          sx={{
            fontFamily: '"Playfair Display", serif',
            fontWeight: 700,
            fontSize: { xs: '2.2rem', md: '3rem' },
            color: '#008d80',
            textAlign: 'center',
            mb: 2,
          }}
        >
          Frequently Asked Questions
        </Typography>
        <Typography
          sx={{
            fontFamily: '"Source Sans Pro", sans-serif',
            fontSize: '1.1rem',
            color: '#666',
            textAlign: 'center',
            maxWidth: '640px',
            mx: 'auto',
            mb: 6,
          }}
        >
          Answers about booking, policies, and what to expect — plus service-specific guidance from our practitioners.
        </Typography>

        <Typography
          component="h2"
          sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: '1.6rem', color: '#333', mb: 2 }}
        >
          General Questions
        </Typography>
        <Box sx={{ mb: 6 }}>
          {GENERAL_FAQS.map((faq) => (
            <Accordion key={faq.question} sx={{ mb: 1, borderRadius: '12px !important', '&:before': { display: 'none' }, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <AccordionSummary expandIcon={<CaretDown size={18} />}>
                <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontWeight: 600, color: '#333' }}>
                  {faq.question}
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', color: '#666', lineHeight: 1.7 }}>
                  {faq.answer}
                </Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>

        <Typography
          component="h2"
          sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: '1.6rem', color: '#333', mb: 2 }}
        >
          Questions by Service
        </Typography>
        {categories.map((category) => {
          const services = servicesByCategory.get(category.id) || [];
          if (services.length === 0) return null;

          return (
            <Box key={category.id} sx={{ mb: 4 }}>
              <Typography
                component="h3"
                sx={{
                  fontFamily: '"Source Sans Pro", sans-serif',
                  fontWeight: 700,
                  fontSize: '1.1rem',
                  color: '#008d80',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  mb: 1.5,
                }}
              >
                {category.name}
              </Typography>
              {services.map((service) => {
                const hasContent =
                  (service.whoItsFor && service.whoItsFor.length > 0) ||
                  (service.commonConditions && service.commonConditions.length > 0) ||
                  (service.contraindications && service.contraindications.length > 0) ||
                  service.whenToSeeDoctor;
                if (!hasContent) return null;

                return (
                  <Accordion key={service.id} sx={{ mb: 1, borderRadius: '12px !important', '&:before': { display: 'none' }, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                    <AccordionSummary expandIcon={<CaretDown size={18} />}>
                      <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', fontWeight: 600, color: '#333' }}>
                        {service.name}
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {service.whoItsFor && service.whoItsFor.length > 0 && (
                          <Box>
                            <Typography sx={{ fontWeight: 600, color: '#333', mb: 0.5, fontFamily: '"Source Sans Pro", sans-serif' }}>
                              Who is this for?
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                              {service.whoItsFor.map((item) => (
                                <Chip key={item} label={item} size="small" sx={{ bgcolor: '#008d8010', color: '#008d80' }} />
                              ))}
                            </Box>
                          </Box>
                        )}
                        {service.commonConditions && service.commonConditions.length > 0 && (
                          <Box>
                            <Typography sx={{ fontWeight: 600, color: '#333', mb: 0.5, fontFamily: '"Source Sans Pro", sans-serif' }}>
                              Common conditions treated
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                              {service.commonConditions.map((item) => (
                                <Chip key={item} label={item} size="small" sx={{ bgcolor: '#008d8010', color: '#008d80' }} />
                              ))}
                            </Box>
                          </Box>
                        )}
                        {service.whenToSeeDoctor && (
                          <Box>
                            <Typography sx={{ fontWeight: 600, color: '#333', mb: 0.5, fontFamily: '"Source Sans Pro", sans-serif' }}>
                              When to see a doctor instead
                            </Typography>
                            <Typography sx={{ color: '#666', fontFamily: '"Source Sans Pro", sans-serif', lineHeight: 1.7 }}>
                              {service.whenToSeeDoctor}
                            </Typography>
                          </Box>
                        )}
                        {service.contraindications && service.contraindications.length > 0 && (
                          <Box>
                            <Typography sx={{ fontWeight: 600, color: '#333', mb: 0.5, fontFamily: '"Source Sans Pro", sans-serif' }}>
                              Who should not book
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                              {service.contraindications.map((item) => (
                                <Chip key={item} label={item} size="small" sx={{ bgcolor: '#fdecea', color: '#b3261e' }} />
                              ))}
                            </Box>
                          </Box>
                        )}
                        <Link href={`/services/${service.slug}`} style={{ color: '#008d80', fontFamily: '"Source Sans Pro", sans-serif', fontWeight: 600 }}>
                          View full details for {service.name} →
                        </Link>
                      </Box>
                    </AccordionDetails>
                  </Accordion>
                );
              })}
            </Box>
          );
        })}
      </Container>
    </Box>
  );
}
