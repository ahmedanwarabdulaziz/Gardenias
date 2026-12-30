import 'server-only';
import { getSquareClient } from '@/lib/square';
import { addDays, clinicDay, clinicHour } from './dates';
import type { Row, SquareReport } from './types';

const LOCATION_ID = process.env.SQUARE_LOCATION_ID || 'L58QRQRFHFQ4W';
// How far ahead an appointment booked in the period may be.
const FUTURE_DAYS = 120;

type Money = { amount?: bigint | number | null };
const dollars = (money?: Money | null) => Number(money?.amount ?? 0) / 100;

async function collect<T>(pages: AsyncIterable<T>): Promise<T[]> {
  const items: T[] = [];
  for await (const item of pages) items.push(item);
  return items;
}

async function listBookings(from: Date, to: Date) {
  const client = getSquareClient();
  const windows: [Date, Date][] = [];
  // Square only allows 31 days per request.
  for (let start = from; start < to; start = addDays(start, 30)) {
    const end = addDays(start, 30);
    windows.push([start, end < to ? end : to]);
  }
  const results = await Promise.all(
    windows.map(async ([start, end]) =>
      collect(
        await client.bookings.list({
          locationId: LOCATION_ID,
          startAtMin: start.toISOString(),
          startAtMax: end.toISOString(),
          limit: 100,
        })
      )
    )
  );
  return [...new Map(results.flat().map((b) => [b.id, b])).values()];
}

const tally = (map: Map<string, Record<string, number>>, key: string, field: string, by = 1) => {
  const row = map.get(key) ?? {};
  row[field] = (row[field] ?? 0) + by;
  map.set(key, row);
};
const rows = (map: Map<string, Record<string, number>>, sortBy: string): Row[] =>
  [...map.entries()]
    .map(([name, values]) => ({ name, ...values }) as Row)
    .sort((a, b) => Number(b[sortBy] ?? 0) - Number(a[sortBy] ?? 0));

export async function getSquareReport(days: number): Promise<SquareReport> {
  const client = getSquareClient();
  const now = new Date();
  // Whole clinic days, today included, the same way Google Analytics counts them.
  const firstDay = clinicDay(addDays(now, 1 - days));
  const previousFirstDay = clinicDay(addDays(now, 1 - days * 2));
  // Fetch a day extra; the clinic-day checks below do the exact cut.
  const previousFrom = addDays(now, -days * 2);

  const [bookings, payments, catalog, team] = await Promise.all([
    listBookings(previousFrom, addDays(now, FUTURE_DAYS)),
    client.payments
      .list({ locationId: LOCATION_ID, beginTime: previousFrom.toISOString(), limit: 100 })
      .then(collect),
    client.catalog.list({ types: 'ITEM' }).then(collect),
    client.bookings.teamMemberProfiles.list({}).then(collect),
  ]);

  const variations = new Map<string, { service: string; price: number }>();
  for (const item of catalog) {
    if (item.type !== 'ITEM') continue;
    for (const variation of item.itemData?.variations ?? []) {
      if (variation.type !== 'ITEM_VARIATION' || !variation.id) continue;
      variations.set(variation.id, {
        service: item.itemData?.name?.trim() || 'Unnamed service',
        price: dollars(variation.itemVariationData?.priceMoney),
      });
    }
  }
  const staffNames = new Map(
    team.map((t) => [t.teamMemberId, t.displayName?.replace(' (additional availability)', '').trim() ?? 'Unknown'])
  );

  const report: SquareReport = {
    made: 0, madeOnline: 0, madeByPartner: 0, madeByStaff: 0,
    cancelledByCustomer: 0, cancelledByClinic: 0, noShow: 0,
    onlineValue: 0, revenue: 0, payments: 0, newClients: 0,
    previous: { made: 0, madeOnline: 0, revenue: 0 },
    daily: [], services: [], staff: [], hourBooked: [], leadTime: [],
  };

  const daily = new Map<string, SquareReport['daily'][number]>();
  for (let i = days - 1; i >= 0; i--) {
    const date = clinicDay(addDays(now, -i));
    daily.set(date, { date, online: 0, partner: 0, staff: 0, revenue: 0 });
  }

  const services = new Map<string, Record<string, number>>();
  const staff = new Map<string, Record<string, number>>();
  const hours = Array.from({ length: 24 }, () => 0);
  const lead = { 'Same day': 0, '1–2 days': 0, '3–7 days': 0, '8–14 days': 0, '15+ days': 0 };

  for (const booking of bookings) {
    const createdAt = booking.createdAt ? new Date(booking.createdAt) : null;
    if (!createdAt || clinicDay(createdAt) < previousFirstDay) continue;
    const source = booking.source === 'FIRST_PARTY_MERCHANT' ? 'staff'
      : booking.source === 'THIRD_PARTY_BUYER' ? 'partner' : 'online';

    if (clinicDay(createdAt) < firstDay) {
      report.previous.made++;
      if (source === 'online') report.previous.madeOnline++;
      continue;
    }

    report.made++;
    if (source === 'online') report.madeOnline++;
    else if (source === 'partner') report.madeByPartner++;
    else report.madeByStaff++;

    const cancelled = booking.status === 'CANCELLED_BY_CUSTOMER' || booking.status === 'CANCELLED_BY_SELLER';
    if (booking.status === 'CANCELLED_BY_CUSTOMER') report.cancelledByCustomer++;
    if (booking.status === 'CANCELLED_BY_SELLER') report.cancelledByClinic++;
    if (booking.status === 'NO_SHOW') report.noShow++;

    const bucket = daily.get(clinicDay(createdAt));
    if (bucket) bucket[source]++;

    for (const segment of booking.appointmentSegments ?? []) {
      const variation = variations.get(segment.serviceVariationId ?? '');
      const service = variation?.service ?? 'Removed service';
      tally(services, service, 'total');
      tally(services, service, source);
      if (cancelled) tally(services, service, 'cancelled');
      else if (source === 'online') report.onlineValue += variation?.price ?? 0;
      const person = staffNames.get(segment.teamMemberId ?? '') ?? 'Unknown';
      tally(staff, person, 'total');
      tally(staff, person, source);
      if (cancelled) tally(staff, person, 'cancelled');
    }

    // When and how far ahead customers book by themselves.
    if (source !== 'staff' && booking.startAt) {
      hours[clinicHour(createdAt)]++;
      const gap = (new Date(booking.startAt).getTime() - createdAt.getTime()) / 86_400_000;
      lead[gap < 1 ? 'Same day' : gap < 3 ? '1–2 days' : gap < 8 ? '3–7 days' : gap < 15 ? '8–14 days' : '15+ days']++;
    }
  }

  for (const payment of payments) {
    if (payment.status !== 'COMPLETED' || !payment.createdAt) continue;
    const createdAt = new Date(payment.createdAt);
    const amount = dollars(payment.amountMoney);
    if (clinicDay(createdAt) < previousFirstDay) continue;
    if (clinicDay(createdAt) < firstDay) {
      report.previous.revenue += amount;
      continue;
    }
    report.revenue += amount;
    report.payments++;
    const bucket = daily.get(clinicDay(createdAt));
    if (bucket) bucket.revenue += amount;
  }

  let cursor: string | undefined;
  do {
    const page = await client.customers.search({
      cursor,
      limit: BigInt(100),
      query: { filter: { createdAt: { startAt: addDays(now, -days).toISOString(), endAt: now.toISOString() } } },
    });
    report.newClients += page.customers?.length ?? 0;
    cursor = page.cursor;
  } while (cursor);

  report.daily = [...daily.values()];
  report.services = rows(services, 'total');
  report.staff = rows(staff, 'total');
  report.hourBooked = hours.map((count, h) => ({ name: `${h}:00`, bookings: count }));
  report.leadTime = Object.entries(lead).map(([name, bookings]) => ({ name, bookings }));
  return report;
}
