'use client';

import { Box, Container, Typography } from '@mui/material';
import { ShieldCheck, CreditCard, CalendarX } from 'phosphor-react';

interface ServicePolicySectionProps {
  insuranceCoverage?: boolean;
  insuranceNotes?: string;
  directBilling?: boolean;
  cancellationPolicy?: string;
}

export default function ServicePolicySection({
  insuranceCoverage,
  insuranceNotes,
  directBilling,
  cancellationPolicy,
}: ServicePolicySectionProps) {
  const hasInsuranceInfo = insuranceCoverage || !!insuranceNotes;

  if (!hasInsuranceInfo && !directBilling && !cancellationPolicy) {
    return null;
  }

  const items = [
    hasInsuranceInfo && {
      icon: <ShieldCheck size={28} weight="duotone" color="#008d80" />,
      title: 'Insurance Coverage',
      description:
        insuranceNotes ||
        (insuranceCoverage
          ? 'This service is typically covered by extended health insurance plans. Please check with your provider for specific coverage details.'
          : undefined),
    },
    directBilling && {
      icon: <CreditCard size={28} weight="duotone" color="#008d80" />,
      title: 'Direct Billing Available',
      description: 'We can bill your insurance provider directly, so you only pay the difference (if any) at your appointment.',
    },
    cancellationPolicy && {
      icon: <CalendarX size={28} weight="duotone" color="#008d80" />,
      title: 'Cancellation Policy',
      description: cancellationPolicy,
    },
  ].filter(Boolean) as { icon: React.ReactNode; title: string; description?: string }[];

  return (
    <Box sx={{ py: 8, backgroundColor: 'white' }}>
      <Container maxWidth="lg">
        <Typography
          component="h2"
          sx={{
            fontFamily: 'Playfair Display, serif',
            fontSize: { xs: '1.8rem', md: '2.2rem' },
            fontWeight: 700,
            color: '#333',
            textAlign: 'center',
            mb: 5,
          }}
        >
          Good to Know
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: `repeat(${items.length}, 1fr)` },
            gap: 4,
          }}
        >
          {items.map((item) => (
            <Box
              key={item.title}
              sx={{
                p: 4,
                borderRadius: 3,
                border: '1px solid #e0e0e0',
                backgroundColor: '#f8faf9',
              }}
            >
              <Box sx={{ mb: 2 }}>{item.icon}</Box>
              <Typography
                sx={{
                  fontFamily: '"Source Sans 3", sans-serif',
                  fontWeight: 700,
                  fontSize: '1.1rem',
                  color: '#333',
                  mb: 1,
                }}
              >
                {item.title}
              </Typography>
              {item.description && (
                <Typography
                  sx={{
                    fontFamily: '"Source Sans 3", sans-serif',
                    fontSize: '0.95rem',
                    color: '#666',
                    lineHeight: 1.7,
                  }}
                >
                  {item.description}
                </Typography>
              )}
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
}
