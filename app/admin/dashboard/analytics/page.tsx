'use client';

import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Link, Tab, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Tabs, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { AnalyticsResponse, Row, Section } from '@/lib/analytics/types';

type Column = [key: string, label: string];

const money = (value: number) =>
  value.toLocaleString('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });

function downloadCsv(fileName: string, columns: Column[], rows: object[]) {
  const cell = (value: unknown) => {
    let text = String(value ?? '');
    // Search terms come from the public: stop spreadsheets running them as formulas.
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const lines = [columns.map(([, label]) => cell(label)).join(',')];
  for (const row of rows) lines.push(columns.map(([key]) => cell((row as Record<string, unknown>)[key])).join(','));
  const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${fileName}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function Kpi({ label, value, previous, note }: { label: string; value: string | number; previous?: [number, number]; note?: string }) {
  const change = previous && previous[1] > 0 ? Math.round(((previous[0] - previous[1]) / previous[1]) * 100) : null;
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h4" sx={{ my: 0.5 }}>{value}</Typography>
        {change !== null && (
          <Typography variant="body2" color={change >= 0 ? 'success.main' : 'error.main'}>
            {change >= 0 ? '▲' : '▼'} {Math.abs(change)}% vs the period before
          </Typography>
        )}
        {note && <Typography variant="caption" color="text.secondary">{note}</Typography>}
      </CardContent>
    </Card>
  );
}

function DataTable({ title, rows, columns, hint }: { title: string; rows: Row[]; columns: Column[]; hint?: string }) {
  return (
    <Card variant="outlined" sx={{ minWidth: 0 }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <Typography variant="h6">{title}</Typography>
          <Button size="small" disabled={!rows.length} onClick={() => downloadCsv(title, columns, rows)}>Download</Button>
        </Box>
        {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
        {rows.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 2 }}>No data for this period yet.</Typography>
        ) : (
          <TableContainer sx={{ maxHeight: 420 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  {columns.map(([key, label], i) => <TableCell key={key} align={i ? 'right' : 'left'}>{label}</TableCell>)}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.name} hover>
                    {columns.map(([key], i) => (
                      <TableCell key={key} align={i ? 'right' : 'left'} sx={i ? { whiteSpace: 'nowrap', px: 1 } : { minWidth: 150, overflowWrap: 'anywhere' }}>{row[key] ?? 0}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>
    </Card>
  );
}

function Unavailable<T>({ section, name }: { section: Section<T>; name: string }) {
  if (section.status === 'ok') return null;
  return (
    <Alert severity={section.status === 'error' ? 'error' : 'info'} sx={{ mb: 2 }}>
      <strong>{name} {section.status === 'error' ? 'could not load' : 'is not connected yet'}.</strong> {section.message}
    </Alert>
  );
}

const grid = (min: number) => ({ display: 'grid', gap: 2, gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))`, mb: 2 });
const traffic: Column[] = [['activeUsers', 'Visitors'], ['sessions', 'Visits']];

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [tab, setTab] = useState(0);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    fetch(`/api/admin/analytics?days=${days}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(response.status === 401 ? 'Please sign in again.' : 'Could not load the data.');
        return (await response.json()) as AnalyticsResponse;
      })
      .then((result) => { if (!stale) { setData(result); setError(''); } })
      .catch((reason: Error) => { if (!stale) setError(reason.message); });
    return () => { stale = true; };
  }, [days]);

  const loading = !error && data?.days !== days;
  const square = data?.square.status === 'ok' ? data.square.data : null;
  const google = data?.google.status === 'ok' ? data.google.data : null;
  const search = data?.search.status === 'ok' ? data.search.data : null;

  const journey = data && square
    ? square.daily.map((day) => ({
        date: day.date.slice(5),
        'Website visitors': google?.daily.find((g) => g.date === day.date)?.visitors,
        'Book clicks': google?.daily.find((g) => g.date === day.date)?.bookClicks,
        'Online bookings': day.online + day.partner,
        'Booked by staff': day.staff,
        Revenue: Math.round(day.revenue),
      }))
    : [];

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 2 }}>
        <Box>
          <Typography variant="h4">Website tracking</Typography>
          {data && <Typography color="text.secondary">{data.from} to {data.to}</Typography>}
        </Box>
        <ToggleButtonGroup size="small" exclusive value={days} onChange={(_, value) => value && setDays(value)}>
          {[7, 30, 90].map((d) => <ToggleButton key={d} value={d}>{d} days</ToggleButton>)}
        </ToggleButtonGroup>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading && <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2 }}><CircularProgress size={20} /> Loading…</Box>}

      {data && (
        <>
          <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" sx={{ mb: 2 }}>
            {['Overview', 'Where visitors come from', 'What they did on the website', 'What happened in Square'].map((label) => <Tab key={label} label={label} />)}
          </Tabs>

          {tab === 0 && (
            <>
              <Unavailable section={data.google} name="Google Analytics" />
              <Unavailable section={data.square} name="Square" />
              <Box sx={grid(190)}>
                <Kpi label="Website visitors" value={google ? google.totals.activeUsers : '—'} previous={google ? [google.totals.activeUsers, google.previous.activeUsers] : undefined} />
                <Kpi label="Clicked Book" value={google ? google.totals.bookClicks : '—'} previous={google ? [google.totals.bookClicks, google.previous.bookClicks] : undefined} note="Counted since 30 Dec 2026" />
                <Kpi label="Booked online in Square" value={square ? square.madeOnline + square.madeByPartner : '—'} previous={undefined} note="From the website, Square's page or partners" />
                <Kpi label="All bookings made" value={square ? square.made : '—'} previous={square ? [square.made, square.previous.made] : undefined} />
                <Kpi note="Completed payments, before refunds" label="Money collected" value={square ? money(square.revenue) : '—'} previous={square ? [square.revenue, square.previous.revenue] : undefined} />
                <Kpi label="New clients in Square" value={square ? square.newClients : '—'} />
              </Box>
              {square && (
                <>
                  <Card variant="outlined" sx={{ mb: 2 }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="h6">Day by day</Typography>
                        <Button size="small" onClick={() => downloadCsv('Day by day', ['date', 'Website visitors', 'Book clicks', 'Online bookings', 'Booked by staff', 'Revenue'].map((k) => [k, k] as Column), journey)}>Download</Button>
                      </Box>
                      <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={journey}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" />
                          <YAxis allowDecimals={false} />
                          <Tooltip />
                          <Legend />
                          {google && <Line dataKey="Website visitors" stroke="#1976d2" dot={false} />}
                          {google && <Line dataKey="Book clicks" stroke="#ef6c00" dot={false} />}
                          <Line dataKey="Online bookings" stroke="#008d80" strokeWidth={2} dot={false} />
                          <Line dataKey="Booked by staff" stroke="#9e9e9e" dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                  <Alert severity="info">
                    Square does not tell us which website visitor made which booking, so compare the clicks and online bookings as trends, not person by person.
                  </Alert>
                </>
              )}
            </>
          )}

          {tab === 1 && (
            <>
              <Unavailable section={data.search} name="Google Search keywords" />
              <Unavailable section={data.google} name="Google Analytics" />
              {search && (
                <>
                  <Box sx={grid(220)}>
                    <Kpi label="Clicks from Google Search" value={search.clicks} />
                    <Kpi label="Times shown in Google" value={search.impressions} />
                  </Box>
                  <Box sx={grid(420)}>
                    <DataTable title="Search keywords" hint="Google reports these about 2 days late and hides very rare searches." rows={search.keywords} columns={[['name', 'Keyword'], ['clicks', 'Clicks'], ['impressions', 'Shown'], ['ctr', 'Click %'], ['position', 'Position']]} />
                    <DataTable title="Pages found in Google" rows={search.pages} columns={[['name', 'Page'], ['clicks', 'Clicks'], ['impressions', 'Shown'], ['position', 'Position']]} />
                  </Box>
                </>
              )}
              {google && (
                <Box sx={grid(360)}>
                  <DataTable title="Channels" rows={google.channels} columns={[['name', 'Channel'], ...traffic]} />
                  <DataTable title="Source and medium" rows={google.sources} columns={[['name', 'Source'], ...traffic]} />
                  <DataTable title="Cities" rows={google.cities} columns={[['name', 'City'], ...traffic]} />
                  <DataTable title="Devices" rows={google.devices} columns={[['name', 'Device'], ...traffic]} />
                </Box>
              )}
            </>
          )}

          {tab === 2 && (
            <>
              <Unavailable section={data.google} name="Google Analytics" />
              {google && (
                <>
                  <Box sx={grid(220)}>
                    <Kpi label="Visits" value={google.totals.sessions} />
                    <Kpi label="Pages viewed" value={google.totals.screenPageViews} />
                    <Kpi label="Engaged visits" value={`${Math.round(google.totals.engagementRate * 100)}%`} />
                    <Kpi label="Average visit" value={`${Math.round(google.totals.averageSessionDuration)} sec`} />
                  </Box>
                  <Box sx={grid(420)}>
                    <DataTable title="Most viewed pages" rows={google.pages} columns={[['name', 'Page'], ['screenPageViews', 'Views'], ['activeUsers', 'Visitors']]} />
                    <DataTable title="First page they landed on" rows={google.landingPages} columns={[['name', 'Page'], ...traffic]} />
                    <DataTable title="Pages where they clicked Book" rows={google.bookClickPages} columns={[['name', 'Page'], ['eventCount', 'Clicks']]} />
                    <DataTable title="All actions" hint="book_click = Book button, contact_click = phone, email or directions." rows={google.events} columns={[['name', 'Action'], ['eventCount', 'Times'], ['activeUsers', 'Visitors']]} />
                  </Box>
                </>
              )}
              <Alert severity="info">
                To watch recordings of visits and heatmaps, open{' '}
                <Link href="https://clarity.microsoft.com/projects/view/uw7utc0eaq/dashboard" target="_blank" rel="noopener">Microsoft Clarity</Link>.
              </Alert>
            </>
          )}

          {tab === 3 && (
            <>
              <Unavailable section={data.square} name="Square" />
              {square && (
                <>
                  <Box sx={grid(190)}>
                    <Kpi label="Booked by customers online" value={square.madeOnline} previous={[square.madeOnline, square.previous.madeOnline]} />
                    <Kpi label="Booked through partners" value={square.madeByPartner} />
                    <Kpi label="Entered by your team" value={square.madeByStaff} />
                    <Kpi label="Cancelled by customers" value={square.cancelledByCustomer} />
                    <Kpi label="Cancelled by the clinic" value={square.cancelledByClinic} />
                    <Kpi label="No-shows" value={square.noShow} />
                    <Kpi label="Value of online bookings" value={money(square.onlineValue)} note="List price, not cancelled" />
                    <Kpi label="Payments" value={square.payments} />
                  </Box>
                  <Card variant="outlined" sx={{ mb: 2 }}>
                    <CardContent>
                      <Typography variant="h6">Money collected per day</Typography>
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={journey}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="Revenue" fill="#008d80" />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                  <Box sx={grid(440)}>
                    <DataTable title="Services booked" rows={square.services} columns={[['name', 'Service'], ['total', 'All'], ['online', 'Online'], ['partner', 'Partner'], ['staff', 'By team'], ['cancelled', 'Cancelled']]} />
                    <DataTable title="Practitioners booked" rows={square.staff} columns={[['name', 'Practitioner'], ['total', 'All'], ['online', 'Online'], ['partner', 'Partner'], ['staff', 'By team'], ['cancelled', 'Cancelled']]} />
                    <DataTable title="What time customers book" hint="Online and partner bookings, clinic time." rows={square.hourBooked} columns={[['name', 'Hour'], ['bookings', 'Bookings']]} />
                    <DataTable title="How far ahead customers book" hint="Online and partner bookings." rows={square.leadTime} columns={[['name', 'Ahead'], ['bookings', 'Bookings']]} />
                  </Box>
                </>
              )}
            </>
          )}
        </>
      )}
    </Box>
  );
}
