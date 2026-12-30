import { createThrottle, redact } from './alertText';
import { sendMail } from './mail';

const allow = createThrottle();

// The real console.error, saved before instrumentation wraps it.
const log = console.error.bind(console);

/** Emails the clinic about a failure. Never throws. */
export async function sendAlert(what: string, reason: string, page = ''): Promise<void> {
  if (process.env.VERCEL_ENV !== 'production') return;
  const title = redact(what).slice(0, 120);
  const detail = redact(reason);
  if (!allow(`${title}|${detail.slice(0, 200)}`)) return;
  try {
    await sendMail({
      to: process.env.ALERT_TO?.trim() || 'care@gardenias-healthcare.net',
      subject: `Website problem: ${title}`.replace(/[\r\n]+/g, ' '),
      text: [
        `What failed: ${title}`,
        `Page: ${redact(page) || '-'}`,
        `When: ${new Date().toLocaleString('en-CA', { timeZone: 'America/Toronto' })} (Toronto)`,
        '',
        'Reason:',
        detail,
        '',
        'The same problem is not emailed again for 30 minutes.',
      ].join('\n'),
    });
  } catch (error) {
    log('Alert email failed:', error instanceof Error ? error.message : error);
  }
}
