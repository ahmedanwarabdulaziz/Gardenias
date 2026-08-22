'use client';

import { useEffect, useState } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { createClient } from '@/lib/supabase/client';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

// Real access control happens in middleware.ts, which redirects
// unauthenticated/non-admin requests before this component ever renders.
// This just avoids a flash of dashboard content while the session loads.
export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          gap: 2,
        }}
      >
        <CircularProgress size={60} />
        <Typography variant="h6" color="text.secondary">
          Checking authentication...
        </Typography>
      </Box>
    );
  }

  return <>{children}</>;
}
