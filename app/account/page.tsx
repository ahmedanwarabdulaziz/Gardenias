import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Stack,
  Chip,
  Divider,
} from '@mui/material';
import { createClient } from '@/lib/supabase/server';
import { getCustomerBookings } from '@/lib/square';
import SignOutButton from '@/components/account/SignOutButton';

interface DisplayBooking {
  id: string;
  startAt: string;
  status: string;
  serviceName: string;
  serviceSlug?: string;
}

const CANCELED_STATUSES = new Set(['CANCELLED_BY_CUSTOMER', 'CANCELLED_BY_SELLER', 'CANCELED_BY_CUSTOMER', 'CANCELED_BY_SELLER']);

function formatStatus(status: string): string {
  if (status === 'ACCEPTED') return 'Confirmed';
  if (status === 'PENDING') return 'Pending';
  if (CANCELED_STATUSES.has(status)) return 'Cancelled';
  return status;
}

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/account/login?next=/account');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('first_name, last_name, phone, square_customer_id')
    .eq('id', user.id)
    .single();

  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ');

  let upcoming: DisplayBooking[] = [];
  let past: DisplayBooking[] = [];

  if (profile?.square_customer_id) {
    try {
      const [rawBookings, { data: services }] = await Promise.all([
        getCustomerBookings(profile.square_customer_id),
        supabase.from('services').select('name, slug, square_variations').eq('is_active', true),
      ]);

      const variationToService = new Map<string, { name: string; slug?: string }>();
      for (const service of services || []) {
        const variations = (service.square_variations as Array<{ variationId?: string }> | null) || [];
        for (const variation of variations) {
          if (variation.variationId) {
            variationToService.set(variation.variationId, { name: service.name, slug: service.slug });
          }
        }
      }

      const now = Date.now();
      const displayBookings: DisplayBooking[] = rawBookings
        .filter((b) => b.id && b.startAt)
        .map((b) => {
          const segment = (b.appointmentSegments as Array<{ serviceVariationId?: string }> | undefined)?.[0];
          const resolved = segment?.serviceVariationId ? variationToService.get(segment.serviceVariationId) : undefined;
          return {
            id: b.id as string,
            startAt: b.startAt as string,
            status: (b.status as string) || '',
            serviceName: resolved?.name || 'Appointment',
            serviceSlug: resolved?.slug,
          };
        });

      upcoming = displayBookings
        .filter((b) => new Date(b.startAt).getTime() >= now && !CANCELED_STATUSES.has(b.status))
        .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
      past = displayBookings
        .filter((b) => new Date(b.startAt).getTime() < now || CANCELED_STATUSES.has(b.status))
        .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());
    } catch (error) {
      console.error('Error loading booking history:', error);
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', py: { xs: 4, md: 8 }, px: 2, bgcolor: '#f8faf9' }}>
      <Container maxWidth="sm">
        <Paper elevation={2} sx={{ p: 4, borderRadius: 2, mb: 3 }}>
          <Typography variant="h4" component="h1" gutterBottom>
            My Account
          </Typography>

          <Stack spacing={1} sx={{ mb: 3 }}>
            {name && <Typography>{name}</Typography>}
            <Typography color="text.secondary">{user.email}</Typography>
            {profile?.phone && <Typography color="text.secondary">{profile.phone}</Typography>}
          </Stack>

          <Stack direction="row" spacing={2}>
            <Button component={Link} href="/book" variant="contained">
              Book an Appointment
            </Button>
            <SignOutButton />
          </Stack>
        </Paper>

        {upcoming.length > 0 && (
          <Paper elevation={2} sx={{ p: 4, borderRadius: 2, mb: 3 }}>
            <Typography variant="h6" component="h2" gutterBottom>
              Upcoming Appointments
            </Typography>
            <Stack divider={<Divider />} spacing={2} sx={{ mt: 2 }}>
              {upcoming.map((booking) => (
                <Box key={booking.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>{booking.serviceName}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {new Date(booking.startAt).toLocaleString('en-CA', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </Typography>
                  </Box>
                  <Chip label={formatStatus(booking.status)} size="small" color={booking.status === 'ACCEPTED' ? 'success' : 'default'} />
                </Box>
              ))}
            </Stack>
          </Paper>
        )}

        {past.length > 0 && (
          <Paper elevation={2} sx={{ p: 4, borderRadius: 2 }}>
            <Typography variant="h6" component="h2" gutterBottom>
              Past Appointments
            </Typography>
            <Stack divider={<Divider />} spacing={2} sx={{ mt: 2 }}>
              {past.map((booking) => (
                <Box key={booking.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>{booking.serviceName}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {new Date(booking.startAt).toLocaleDateString('en-CA', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                      {CANCELED_STATUSES.has(booking.status) ? ' · Cancelled' : ''}
                    </Typography>
                  </Box>
                  <Button
                    component={Link}
                    href={booking.serviceSlug ? `/book?service=${booking.serviceSlug}` : '/book'}
                    variant="outlined"
                    size="small"
                  >
                    Book Again
                  </Button>
                </Box>
              ))}
            </Stack>
          </Paper>
        )}
      </Container>
    </Box>
  );
}
