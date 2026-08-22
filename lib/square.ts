import { SquareClient, SquareEnvironment } from 'square';

// Singleton Square client instance (server-side only)
let squareClient: SquareClient | null = null;

export function getSquareClient(): SquareClient {
  if (!squareClient) {
    const accessToken = process.env.SQUARE_ACCESS_TOKEN;
    if (!accessToken) {
      throw new Error('SQUARE_ACCESS_TOKEN environment variable is not set');
    }

    const environment = process.env.SQUARE_ENVIRONMENT === 'production'
      ? SquareEnvironment.Production
      : SquareEnvironment.Sandbox;

    squareClient = new SquareClient({
      token: accessToken,
      environment,
    });
  }

  return squareClient;
}

// Square SDK errors carry the actual decline/conflict/rate-limit reason in
// `error.body.errors[].detail`, not in `error.message` — without unwrapping
// this, callers only ever see a generic "Request failed" string. Also maps
// Square's 429 to a distinct, retry-friendly message instead of a flat 500.
export function extractSquareError(
  error: unknown,
  fallbackMessage: string
): { message: string; status: number } {
  const errObj = error as Record<string, unknown>;
  const statusCode = typeof errObj?.statusCode === 'number' ? errObj.statusCode : undefined;

  if (statusCode === 429) {
    return {
      message: "We're getting a lot of requests right now — please try again in a moment.",
      status: 429,
    };
  }

  if (errObj?.body && typeof errObj.body === 'object') {
    const body = errObj.body as { errors?: Array<{ detail?: string }> };
    const detail = body.errors?.map((e) => e.detail).filter(Boolean).join(', ');
    if (detail) {
      return { message: detail, status: statusCode ?? 500 };
    }
  }

  if (error instanceof Error) {
    return { message: error.message || fallbackMessage, status: statusCode ?? 500 };
  }

  return { message: fallbackMessage, status: statusCode ?? 500 };
}

// Fetches a customer's booking history, most recent first. Square's SDK
// paginates via cursor rather than returning everything at once; capped at
// a few pages since this is for a single customer's own history, not a
// business-wide report.
export async function getCustomerBookings(customerId: string) {
  const client = getSquareClient();
  const bookings: Array<Record<string, unknown>> = [];
  let cursor: string | undefined;
  let pages = 0;

  do {
    const res: any = await client.bookings.list({ customerId, limit: 50, cursor });
    bookings.push(...(res.data || res.bookings || []));
    cursor = res.cursor || res.data?.cursor || undefined;
    pages += 1;
  } while (cursor && pages < 5);

  return bookings.sort((a, b) => {
    const aTime = a.startAt ? new Date(a.startAt as string).getTime() : 0;
    const bTime = b.startAt ? new Date(b.startAt as string).getTime() : 0;
    return bTime - aTime;
  });
}

// Helper to serialize BigInt values in Square API responses.
// Returns unknown because JSON roundtrip erases the original SDK type.
// Callers must cast to their expected shape.
export function serializeSquareData(data: unknown): unknown {
  return JSON.parse(
    JSON.stringify(data, (_key, value) =>
      typeof value === 'bigint' ? value.toString() : value
    )
  );
}
