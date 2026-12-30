import 'server-only';
import { createSign } from 'node:crypto';
import { addDays, clinicDay } from './dates';
import type { GoogleReport, Row, SearchReport, Section } from './types';

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

/** The service account key, pasted as JSON (or base64 of the JSON). */
function readServiceAccount(): ServiceAccount | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY?.trim();
  if (!raw) return null;
  const json = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
  const key = JSON.parse(json) as ServiceAccount;
  return key.client_email && key.private_key ? key : null;
}

async function getToken(account: ServiceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(account.private_key, 'base64url');
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error_description || 'Google sign-in failed');
  return body.access_token as string;
}

async function post(url: string, token: string, body: object) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.error?.message || `Google returned ${response.status}`);
  return json;
}

type GaReport = {
  rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[];
};

const toRows = (report: GaReport | undefined, metrics: string[]): Row[] =>
  (report?.rows ?? []).map((row) => ({
    name: row.dimensionValues?.map((d) => d.value).join(' / ') || 'total',
    ...Object.fromEntries(metrics.map((m, i) => [m, Number(row.metricValues?.[i]?.value ?? 0)])),
  }));

async function analytics(days: number, token: string, propertyId: string): Promise<GoogleReport> {
  const current = [{ startDate: `${days - 1}daysAgo`, endDate: 'today' }];
  const previous = [{ startDate: `${days * 2 - 1}daysAgo`, endDate: `${days}daysAgo` }];
  const bookClick = { filter: { fieldName: 'eventName', stringFilter: { value: 'book_click' } } };

  const report = (dimensions: string[], metrics: string[], extra: object = {}) => ({
    dateRanges: current,
    dimensions: dimensions.map((name) => ({ name })),
    metrics: metrics.map((name) => ({ name })),
    limit: 50,
    ...extra,
  });

  const totalMetrics = ['activeUsers', 'newUsers', 'sessions', 'screenPageViews', 'engagementRate', 'averageSessionDuration'];
  const traffic = ['activeUsers', 'sessions'];
  const requests = [
    report([], totalMetrics),
    report([], totalMetrics, { dateRanges: previous }),
    report(['date'], ['activeUsers'], { limit: 400 }),
    report(['date'], ['eventCount'], { dimensionFilter: bookClick, limit: 400 }),
    report(['sessionDefaultChannelGroup'], traffic),
    report(['sessionSourceMedium'], traffic),
    report(['pagePath'], ['screenPageViews', 'activeUsers']),
    report(['landingPage'], traffic),
    report(['deviceCategory'], traffic),
    report(['city'], traffic),
    report(['eventName'], ['eventCount', 'activeUsers']),
    report(['pagePath'], ['eventCount'], { dimensionFilter: bookClick }),
    report([], ['eventCount'], { dimensionFilter: bookClick }),
    report([], ['eventCount'], { dimensionFilter: bookClick, dateRanges: previous }),
  ];

  // Google accepts at most five reports per call.
  const batches = [];
  for (let i = 0; i < requests.length; i += 5) {
    batches.push(
      post(`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:batchRunReports`, token, {
        requests: requests.slice(i, i + 5),
      })
    );
  }
  const r: GaReport[] = (await Promise.all(batches)).flatMap((b) => b.reports ?? []);

  const totals = (main: GaReport, clicks: GaReport) => ({
    ...Object.fromEntries(totalMetrics.map((m, i) => [m, Number(main.rows?.[0]?.metricValues?.[i]?.value ?? 0)])),
    bookClicks: Number(clicks.rows?.[0]?.metricValues?.[0]?.value ?? 0),
  });

  const visitors = new Map(toRows(r[2], ['n']).map((row) => [row.name, Number(row.n)]));
  const clicks = new Map(toRows(r[3], ['n']).map((row) => [row.name, Number(row.n)]));
  const daily = Array.from({ length: days }, (_, i) => {
    const date = clinicDay(addDays(new Date(), i - days + 1));
    const key = date.replaceAll('-', '');
    return { date, visitors: visitors.get(key) ?? 0, bookClicks: clicks.get(key) ?? 0 };
  });

  const byFirst = (list: Row[], field: string) => list.sort((a, b) => Number(b[field]) - Number(a[field]));

  return {
    totals: totals(r[0], r[12]),
    previous: totals(r[1], r[13]),
    daily,
    channels: byFirst(toRows(r[4], traffic), 'activeUsers'),
    sources: byFirst(toRows(r[5], traffic), 'activeUsers'),
    pages: byFirst(toRows(r[6], ['screenPageViews', 'activeUsers']), 'screenPageViews'),
    landingPages: byFirst(toRows(r[7], traffic), 'sessions'),
    devices: byFirst(toRows(r[8], traffic), 'activeUsers'),
    cities: byFirst(toRows(r[9], traffic), 'activeUsers'),
    events: byFirst(toRows(r[10], ['eventCount', 'activeUsers']), 'eventCount'),
    bookClickPages: byFirst(toRows(r[11], ['eventCount']), 'eventCount'),
  };
}

async function searchConsole(days: number, token: string, site: string): Promise<SearchReport> {
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`;
  const range = { startDate: clinicDay(addDays(new Date(), -days)), endDate: clinicDay(new Date()) };
  const [total, keywords, pages] = await Promise.all(
    [[], ['query'], ['page']].map((dimensions) => post(url, token, { ...range, dimensions, rowLimit: 100 }))
  );
  type GscRow = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };
  const map = (list: GscRow[] | undefined): Row[] =>
    (list ?? []).map((row) => ({
      name: row.keys?.[0] ?? '',
      clicks: row.clicks,
      impressions: row.impressions,
      ctr: Math.round(row.ctr * 1000) / 10,
      position: Math.round(row.position * 10) / 10,
    }));
  return {
    clicks: total.rows?.[0]?.clicks ?? 0,
    impressions: total.rows?.[0]?.impressions ?? 0,
    keywords: map(keywords.rows),
    pages: map(pages.rows),
  };
}

const failed = (error: unknown) => ({
  status: 'error' as const,
  message: error instanceof Error ? error.message : 'Unknown error',
});

export async function getGoogleReports(
  days: number
): Promise<{ google: Section<GoogleReport>; search: Section<SearchReport> }> {
  const missing = (message: string) => ({ status: 'not_connected' as const, message });
  try {
    const account = readServiceAccount();
    if (!account) {
      const message = 'Add GOOGLE_SERVICE_ACCOUNT_KEY in Vercel to connect Google.';
      return { google: missing(message), search: missing(message) };
    }
    const token = await getToken(account);
    const propertyId = process.env.GA4_PROPERTY_ID?.trim();
    const site = process.env.SEARCH_CONSOLE_SITE?.trim() || 'sc-domain:gardenias-healthcare.net';

    const [google, search] = await Promise.all([
      propertyId
        ? analytics(days, token, propertyId).then((data) => ({ status: 'ok' as const, data }), failed)
        : Promise.resolve(missing('Add GA4_PROPERTY_ID in Vercel to show Google Analytics.')),
      searchConsole(days, token, site).then((data) => ({ status: 'ok' as const, data }), failed),
    ]);
    return { google, search };
  } catch (error) {
    return { google: failed(error), search: failed(error) };
  }
}
