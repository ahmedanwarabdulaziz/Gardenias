import { NextRequest, NextResponse } from 'next/server';
import { getSquareClient, serializeSquareData, extractSquareError } from '@/lib/square';
import { randomUUID } from 'crypto';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      locationId,
      startAt,
      teamMemberId,
      serviceVariationId,
      serviceVariationVersion,
      customerFirstName,
      customerLastName,
      customerEmail,
      customerPhone,
      customerNote,
      customerId: clientSuppliedCustomerId,
    } = body;

    if (!locationId || !startAt || !teamMemberId || !serviceVariationId) {
      return NextResponse.json(
        { error: 'Missing required booking fields' },
        { status: 400 }
      );
    }

    const client = getSquareClient();
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    let customerId: string | undefined;

    if (user) {
      // Logged-in booking: the customer id comes from the verified session's
      // profile, never from the request body — a client-supplied customerId
      // could otherwise be spoofed to attach a booking to someone else's
      // Square customer record.
      const { data: profile } = await supabase
        .from('profiles')
        .select('square_customer_id')
        .eq('id', user.id)
        .single();
      customerId = profile?.square_customer_id || undefined;
    } else {
      // Guest booking: trust the customerId returned by the earlier
      // save-card step for this same request flow.
      customerId = clientSuppliedCustomerId || undefined;
    }

    if (!customerId && (customerEmail || customerPhone)) {
      if (customerEmail) {
        const searchResponse = await client.customers.search({
          query: {
            filter: {
              emailAddress: {
                exact: customerEmail,
              },
            },
          },
        });

        if (searchResponse.customers && searchResponse.customers.length > 0) {
          customerId = searchResponse.customers[0].id;
        }
      }

      if (!customerId) {
        const createCustomerResponse = await client.customers.create({
          givenName: customerFirstName || undefined,
          familyName: customerLastName || undefined,
          emailAddress: customerEmail || undefined,
          phoneNumber: customerPhone || undefined,
          idempotencyKey: randomUUID(),
        });
        customerId = createCustomerResponse.customer?.id;
      }

      if (user && customerId) {
        await supabase
          .from('profiles')
          .update({ square_customer_id: customerId })
          .eq('id', user.id)
          .is('square_customer_id', null);
      }
    }

    // Create the booking
    const bookingRequest: Record<string, unknown> = {
      idempotencyKey: randomUUID(),
      booking: {
        locationId,
        startAt,
        customerId,
        customerNote: customerNote || undefined,
        appointmentSegments: [
          {
            teamMemberId,
            serviceVariationId,
            serviceVariationVersion: serviceVariationVersion
              ? BigInt(serviceVariationVersion)
              : undefined,
          },
        ],
      },
    };

    const bookingResponse = await client.bookings.create(
      bookingRequest as unknown as Parameters<typeof client.bookings.create>[0]
    );

    return NextResponse.json({
      booking: serializeSquareData(bookingResponse.booking) as Record<string, unknown>,
      success: true,
    });
  } catch (error: unknown) {
    console.error('Error creating booking:', error);
    const { message, status } = extractSquareError(error, 'Failed to create booking');
    return NextResponse.json({ error: message }, { status });
  }
}
