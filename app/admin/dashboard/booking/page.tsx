'use client';

import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControlLabel,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { createClient } from '@/lib/supabase/client';
import {
  DEFAULT_BOOKING_SETTINGS,
  isSquareUrl,
  type BookingSettings,
} from '@/lib/bookingSettings';

export default function BookingModePage() {
  const [settings, setSettings] = useState<BookingSettings>(DEFAULT_BOOKING_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    createClient()
      .from('booking_settings')
      .select('mode, direct_url')
      .eq('id', 1)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setLoadFailed(true);
          setMessage({
            type: 'error',
            text: `Could not load the setting, so customers are being sent to Square. Run supabase/migrations/0005_booking_settings.sql in the Supabase SQL Editor. (${error?.message ?? 'no row'})`,
          });
        } else {
          setSettings({ mode: data.mode, directUrl: data.direct_url });
        }
        setLoading(false);
      });
  }, []);

  const save = async (next: BookingSettings) => {
    if (!isSquareUrl(next.directUrl)) {
      setMessage({ type: 'error', text: 'The link must be an https link on squareup.com or square.site.' });
      return;
    }
    setSaving(true);
    setMessage(null);
    const { data, error } = await createClient()
      .from('booking_settings')
      .update({ mode: next.mode, direct_url: next.directUrl })
      .eq('id', 1)
      .select('mode')
      .single();
    setSaving(false);
    if (error || !data) {
      setMessage({ type: 'error', text: `Not saved: ${error?.message ?? 'no row updated'}` });
      return;
    }
    setSettings(next);
    setMessage({
      type: 'success',
      text: next.mode === 'api'
        ? 'Saved. Customers now book on this website.'
        : 'Saved. Customers are now sent to Square.',
    });
  };

  if (loading) return <CircularProgress />;

  return (
    <Box sx={{ maxWidth: 720 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Booking Mode
      </Typography>

      {message && <Alert severity={message.type} sx={{ mb: 3 }}>{message.text}</Alert>}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <FormControlLabel
            control={
              <Switch
                checked={settings.mode === 'api'}
                disabled={saving || loadFailed}
                onChange={(event) => save({ ...settings, mode: event.target.checked ? 'api' : 'direct' })}
              />
            }
            label="Use website booking (Square API)"
          />
          <Typography variant="body2" color="text.secondary">
            {settings.mode === 'api'
              ? 'ON: customers book on this website. If booking cannot load, they are sent to Square.'
              : 'OFF: every "Book" button sends customers to your Square booking page.'}
          </Typography>
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth
            label="Square direct booking link"
            value={settings.directUrl}
            disabled={saving || loadFailed}
            onChange={(event) => setSettings({ ...settings, directUrl: event.target.value })}
          />
          <Box sx={{ display: 'flex', gap: 2, mt: 2, flexWrap: 'wrap' }}>
            <Button variant="contained" disabled={saving || loadFailed} onClick={() => save(settings)}>
              Save link
            </Button>
            <Button variant="outlined" href={settings.directUrl} target="_blank" rel="noopener">
              Open Square page
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>Test the website booking</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Only signed-in admins can use this, even while the switch is off. Bookings made here are
            real appointments in Square.
          </Typography>
          <Button variant="outlined" href="/book?preview=api" target="_blank">
            Open test booking
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}
