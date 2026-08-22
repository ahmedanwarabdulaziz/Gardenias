import { NextRequest, NextResponse } from 'next/server';
import { getSquareClient, serializeSquareData, extractSquareError } from '@/lib/square';

function toFutureIsoString(dateInput: string, now: Date): string {
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Invalid date provided to availability search');
  }

  return parsed < now ? now.toISOString() : parsed.toISOString();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { serviceVariationId, teamMemberId, locationId, startDate, endDate } = body;

    if (!serviceVariationId || !locationId || !startDate || !endDate) {
      return NextResponse.json(
        { error: 'Missing required fields: serviceVariationId, locationId, startDate, endDate' },
        { status: 400 },
      );
    }

    const now = new Date();
    const requestedEndDate = new Date(endDate);

    if (Number.isNaN(requestedEndDate.getTime())) {
      return NextResponse.json({ error: 'Invalid endDate provided' }, { status: 400 });
    }

    // Square rejects availability searches that start in the past.
    if (requestedEndDate <= now) {
      return NextResponse.json({ availabilities: [] });
    }

    const safeStartDate = toFutureIsoString(startDate, now);
    const safeEndDate = requestedEndDate.toISOString();

    const client = getSquareClient();

    interface SegmentFilter {
      serviceVariationId: string;
      teamMemberIdFilter?: { any: string[] };
    }

    const segmentFilter: SegmentFilter = {
      serviceVariationId,
    };

    if (teamMemberId) {
      segmentFilter.teamMemberIdFilter = {
        any: [teamMemberId],
      };
    }

    const response = await client.bookings.searchAvailability({
      query: {
        filter: {
          startAtRange: {
            startAt: safeStartDate,
            endAt: safeEndDate,
          },
          locationId,
          segmentFilters: [segmentFilter],
        },
      },
    });

    const availabilities = serializeSquareData(response.availabilities || []) as unknown[];

    return NextResponse.json({ availabilities });
  } catch (error: unknown) {
    console.error('Error searching availability:', error);
    const { message, status } = extractSquareError(error, 'Failed to search availability');
    return NextResponse.json({ error: message }, { status });
  }
}
