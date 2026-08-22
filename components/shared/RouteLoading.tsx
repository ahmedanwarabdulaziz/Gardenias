'use client';

import { Box, Container, Skeleton, Typography } from '@mui/material';

interface RouteLoadingProps {
  eyebrow?: string;
  title?: string;
}

export default function RouteLoading({
  eyebrow = 'Loading',
  title = 'Preparing your next page',
}: RouteLoadingProps) {
  return (
    <Box sx={{ minHeight: '60vh', py: { xs: 6, md: 10 }, bgcolor: '#f8faf9' }}>
      <Container maxWidth="lg">
        <Typography
          sx={{
            fontFamily: '"Source Sans Pro", sans-serif',
            fontWeight: 700,
            color: '#008d80',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            mb: 1,
          }}
        >
          {eyebrow}
        </Typography>
        <Typography
          component="h1"
          sx={{
            fontFamily: '"Playfair Display", serif',
            fontWeight: 700,
            fontSize: { xs: '2rem', md: '3rem' },
            color: '#2c3e50',
            mb: 4,
          }}
        >
          {title}
        </Typography>

        <Box sx={{ display: 'grid', gap: 3 }}>
          <Skeleton variant="rounded" height={220} sx={{ borderRadius: '24px' }} />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: 3,
            }}
          >
            <Skeleton variant="rounded" height={260} sx={{ borderRadius: '20px' }} />
            <Skeleton variant="rounded" height={260} sx={{ borderRadius: '20px' }} />
            <Skeleton variant="rounded" height={260} sx={{ borderRadius: '20px' }} />
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
