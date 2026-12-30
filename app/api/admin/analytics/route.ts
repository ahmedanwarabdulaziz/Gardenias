import { NextRequest, NextResponse } from 'next/server';
import { getSquareReport } from '@/lib/analytics/square';
import { getGoogleReports } from '@/lib/analytics/google';
import { addDays, clinicDay } from '@/lib/analytics/dates';
import type { AnalyticsResponse } from '@/lib/analytics/types';

// Admin only: middleware.ts protects everything under /api/admin.
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const requested = Number(request.nextUrl.searchParams.get('days'));
  const days = [7, 30, 90].includes(requested) ? requested : 30;

  const [square, google] = await Promise.all([
    getSquareReport(days).then(
      (data) => ({ status: 'ok' as const, data }),
      (error) => {
        console.error('Analytics: Square failed', error);
        return { status: 'error' as const, message: 'Could not load Square data. Try again.' };
      }
    ),
    getGoogleReports(days),
  ]);

  const body: AnalyticsResponse = {
    days,
    from: clinicDay(addDays(new Date(), -days + 1)),
    to: clinicDay(new Date()),
    square,
    ...google,
  };
  return NextResponse.json(body);
}
