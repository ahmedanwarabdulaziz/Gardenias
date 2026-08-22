import { Metadata } from 'next';
import { Suspense } from 'react';
import BookingFlow from '@/components/booking/BookingFlow';
import RouteLoading from '@/components/shared/RouteLoading';
import { getBookingLocationId, getBookingServiceCategories } from '@/lib/bookingPublicData';

export const metadata: Metadata = {
  title: 'Book an Appointment - Gardenias Healthcare',
  description: 'Book your massage therapy appointment online. Choose your service, therapist, and preferred time. Easy online scheduling at Gardenias Healthcare in Milton, ON.',
  keywords: 'book appointment, massage therapy booking, schedule massage, Gardenias Healthcare Milton',
};

export default async function BookPage() {
  const [initialCategories, initialLocationId] = await Promise.all([
    getBookingServiceCategories(),
    getBookingLocationId(),
  ]);

  return (
    <Suspense fallback={<RouteLoading eyebrow="Booking" title="Preparing the booking experience" />}>
      <BookingFlow
        initialCategories={initialCategories}
        initialLocationId={initialLocationId}
      />
    </Suspense>
  );
}
