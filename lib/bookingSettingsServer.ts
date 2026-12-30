import 'server-only';
import { createPublicClient } from '@/lib/supabase/public';
import { DEFAULT_BOOKING_SETTINGS, isSquareUrl, type BookingSettings } from '@/lib/bookingSettings';

// Deliberately not cached: flipping the switch in admin must apply at once.
export async function getBookingSettings(): Promise<BookingSettings> {
  try {
    const { data, error } = await createPublicClient()
      .from('booking_settings')
      .select('mode, direct_url')
      .eq('id', 1)
      .abortSignal(AbortSignal.timeout(3000))
      .single();
    if (error || !data) throw error ?? new Error('No booking settings row');
    return {
      mode: data.mode === 'api' ? 'api' : 'direct',
      directUrl: isSquareUrl(data.direct_url) ? data.direct_url : DEFAULT_BOOKING_SETTINGS.directUrl,
    };
  } catch (error) {
    console.error('Error reading booking settings, using Square direct link:', error);
    return DEFAULT_BOOKING_SETTINGS;
  }
}

/** The service's own Square booking link, if one is saved. */
export async function getServiceDirectUrl(slug: string): Promise<string | null> {
  try {
    const { data } = await createPublicClient()
      .from('services')
      .select('booking_link')
      .eq('slug', slug)
      .abortSignal(AbortSignal.timeout(3000))
      .maybeSingle();
    return isSquareUrl(data?.booking_link) ? data.booking_link : null;
  } catch {
    return null;
  }
}
