'use client';

import { useEffect } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { DEFAULT_SQUARE_BOOKING_URL } from '@/lib/bookingSettings';
import { reportFailure } from '@/lib/reportFailure';

// If the booking page crashes, send the customer to Square.
export default function BookingError({ error }: { error: Error }) {
  useEffect(() => {
    console.error('Booking page crashed:', error);
    reportFailure('Booking page crashed', error);
    window.location.replace(DEFAULT_SQUARE_BOOKING_URL);
  }, [error]);

  return (
    <Box sx={{ textAlign: 'center', py: 12, px: 3 }}>
      <Typography sx={{ mb: 3 }}>Taking you to our Square booking page…</Typography>
      <Button variant="contained" href={DEFAULT_SQUARE_BOOKING_URL}>
        Book on Square
      </Button>
    </Box>
  );
}
