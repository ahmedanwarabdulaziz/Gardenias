import { NextRequest, NextResponse } from 'next/server';
import { getSquareClient, serializeSquareData, extractSquareError } from '@/lib/square';
import { randomUUID } from 'crypto';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      sourceId,
      verificationToken,
      customerFirstName,
      customerLastName,
      customerEmail,
      customerPhone,
    } = body;

    console.log('[save-card] Received sourceId:', sourceId ? `${sourceId.substring(0, 20)}...` : 'MISSING');

    if (!sourceId) {
      return NextResponse.json(
        { error: 'Missing card token (sourceId)' },
        { status: 400 }
      );
    }

    if (!customerEmail && !customerPhone) {
      return NextResponse.json(
        { error: 'Customer email or phone is required' },
        { status: 400 }
      );
    }

    const client = getSquareClient();
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    let profileId: string | null = null;
    let customerId: string | undefined;

    // Logged-in customers: reuse their stored Square customer id instead of
    // searching by email every time.
    if (user) {
      profileId = user.id;
      const { data: profile } = await supabase
        .from('profiles')
        .select('square_customer_id')
        .eq('id', user.id)
        .single();
      customerId = profile?.square_customer_id || undefined;
      if (customerId) {
        console.log('[save-card] Using stored Square customer id for logged-in user:', customerId);
      }
    }

    // ── 1. Create or find the customer (guests, or a logged-in user whose
    //       profile doesn't have a Square customer id yet) ───────────────
    if (!customerId && customerEmail) {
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
        console.log('[save-card] Found existing customer:', customerId);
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
      console.log('[save-card] Created new customer:', customerId);
    }

    if (!customerId) {
      return NextResponse.json(
        { error: 'Failed to create or find customer' },
        { status: 500 }
      );
    }

    // Persist the Square customer id onto the profile the first time it's
    // resolved, so future bookings/cards for this user skip the lookup.
    if (profileId) {
      await supabase
        .from('profiles')
        .update({ square_customer_id: customerId })
        .eq('id', profileId)
        .is('square_customer_id', null);
    }

    // ── 2. Save card on file using the Cards API ────────────────────
    console.log('[save-card] Calling cards.create with sourceId and customerId:', customerId);
    const cardResponse = await client.cards.create({
      sourceId,
      verificationToken: verificationToken || undefined,
      card: {
        customerId,
      },
      idempotencyKey: randomUUID(),
    });

    const card = cardResponse.card;
    console.log('[save-card] Card saved successfully:', card?.id);

    return NextResponse.json({
      success: true,
      customerId,
      cardId: card?.id,
      card: serializeSquareData(card) as Record<string, unknown>,
    });
  } catch (error: unknown) {
    console.error('[save-card] Error:', error);
    const { message, status } = extractSquareError(error, 'Failed to save card');
    return NextResponse.json({ error: message }, { status });
  }
}
