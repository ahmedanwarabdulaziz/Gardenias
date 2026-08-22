import { NextResponse } from 'next/server';
import { getBookingLocationId, getBookingServiceCategories } from '@/lib/bookingPublicData';

export async function GET() {
  try {
    const [categories, locationId] = await Promise.all([
      getBookingServiceCategories(),
      getBookingLocationId(),
    ]);

    return NextResponse.json({ categories, locationId });
  } catch (error) {
    console.error('Error fetching booking services:', error);
    return NextResponse.json({ error: 'Failed to fetch services' }, { status: 500 });
  }
}
