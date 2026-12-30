// Shared by server and client code, so keep it free of server-only imports.
export type BookingMode = 'api' | 'direct';

export interface BookingSettings {
  mode: BookingMode;
  directUrl: string;
}

export const DEFAULT_SQUARE_BOOKING_URL =
  'https://book.squareup.com/appointments/3soi14eb3y6t6f/location/L58QRQRFHFQ4W/services';

// Fail safe: if the setting can't be read, customers still reach Square.
export const DEFAULT_BOOKING_SETTINGS: BookingSettings = {
  mode: 'direct',
  directUrl: DEFAULT_SQUARE_BOOKING_URL,
};

/** Only https links on Square's own domains are accepted as redirect targets. */
export function isSquareUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const { protocol, hostname } = new URL(value);
    return protocol === 'https:' && /(^|\.)(squareup\.com|square\.site)$/.test(hostname);
  } catch {
    return false;
  }
}
