import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import BookingFlow from '@/components/booking/BookingFlow';
import RouteLoading from '@/components/shared/RouteLoading';
import { getBookingLocationId, getBookingServiceCategories } from '@/lib/bookingPublicData';
import { getBookingSettings, getServiceDirectUrl } from '@/lib/bookingSettingsServer';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Book an Appointment - Gardenias Healthcare',
  description: 'Book your massage therapy appointment online. Choose your service, therapist, and preferred time. Easy online scheduling at Gardenias Healthcare in Milton, ON.',
  keywords: 'book appointment, massage therapy booking, schedule massage, Gardenias Healthcare Milton',
};

export const dynamic = 'force-dynamic';

const LOAD_TIMEOUT_MS = 10_000;

async function isAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  return data?.role === 'admin';
}

async function loadBookingData() {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Booking data timed out')), LOAD_TIMEOUT_MS),
  );
  try {
    const [categories, locationId] = await Promise.race([
      Promise.all([getBookingServiceCategories(), getBookingLocationId()]),
      timeout,
    ]);
    return categories.length > 0 && locationId ? { categories, locationId } : null;
  } catch (error) {
    console.error('Booking API unavailable, sending customer to Square:', error);
    return null;
  }
}

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; preview?: string }>;
}) {
  const [{ service, preview }, settings] = await Promise.all([searchParams, getBookingSettings()]);

  // Lets a signed-in admin test the website booking while customers go to Square.
  const isPreview = preview === 'api' && (await isAdmin());

  const directUrl = async () =>
    (typeof service === 'string' && (await getServiceDirectUrl(service))) || settings.directUrl;

  if (settings.mode === 'direct' && !isPreview) {
    redirect(await directUrl());
  }

  const data = await loadBookingData();
  if (!data && !isPreview) {
    redirect(await directUrl());
  }

  return (
    <Suspense fallback={<RouteLoading eyebrow="Booking" title="Preparing the booking experience" />}>
      <BookingFlow
        initialCategories={data?.categories ?? []}
        initialLocationId={data?.locationId ?? null}
        fallbackUrl={settings.directUrl}
        autoFallback={!isPreview}
      />
    </Suspense>
  );
}
