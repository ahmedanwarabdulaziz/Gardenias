import { NextResponse } from 'next/server';
import { parseContact } from '@/lib/contact';
import { sendMail } from '@/lib/mail';

// A light brake on repeat sending from one address (per server instance).
const recent = new Map<string, number[]>();
function tooMany(ip: string): boolean {
  const now = Date.now();
  const times = (recent.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  times.push(now);
  recent.set(ip, times);
  return times.length > 5;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  // Hidden field that people never see; only form-filling bots complete it.
  if (body?.website) return NextResponse.json({ ok: true });

  const contact = parseContact(body);
  if (!contact) return NextResponse.json({ error: 'invalid' }, { status: 400 });

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';
  if (tooMany(ip)) return NextResponse.json({ error: 'slow_down' }, { status: 429 });

  try {
    await sendMail({
      to: process.env.CONTACT_TO?.trim() || 'care@gardenias-healthcare.net',
      replyTo: contact.email,
      subject: `Website message: ${contact.subject} from ${contact.name}`,
      text: [
        `Name: ${contact.name}`,
        `Email: ${contact.email}`,
        `Phone: ${contact.phone || '-'}`,
        `Subject: ${contact.subject}`,
        '',
        contact.message,
        '',
        'Press Reply to answer this person.',
      ].join('\n'),
    });
  } catch (error) {
    // The message itself is not logged: it can contain health details.
    console.error('Contact form email failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'send_failed' }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
