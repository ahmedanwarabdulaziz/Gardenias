import { NextResponse, after } from 'next/server';
import { sendAlert } from '@/lib/alerts';

// Receives failure reports from the website's own pages.
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== request.headers.get('host')) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
  const what = text(body?.what, 120);
  const reason = text(body?.reason, 1500);
  if (!what || !reason) return NextResponse.json({ error: 'invalid' }, { status: 400 });

  after(() => sendAlert(what, reason, text(body?.page, 200)));
  return NextResponse.json({ ok: true });
}
