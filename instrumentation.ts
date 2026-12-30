// Emails an alert for server failures, both uncaught ones and those the code
// catches and logs with console.error.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.VERCEL_ENV !== 'production') return;

  const { sendAlert } = await import('./lib/alerts');
  const { after } = await import('next/server');
  const original = console.error.bind(console);

  console.error = (...args: unknown[]) => {
    original(...args);
    const parts = args.map((a) => (a instanceof Error ? a.message : typeof a === 'string' ? a : safeJson(a)));
    const reason = parts.join(' ');
    if (!reason || /Dynamic server usage|Alert email failed/.test(reason)) return;
    const send = () => sendAlert(parts[0].replace(/:\s*$/, ''), reason);
    try {
      after(send); // lets the email finish after the page has been answered
    } catch {
      void send(); // not inside a request
    }
  };
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

export async function onRequestError(
  error: unknown,
  request: { path: string; method: string },
  context: { routeType: string },
) {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { sendAlert } = await import('./lib/alerts');
  await sendAlert(
    `${request.method} ${request.path.split('?')[0]} crashed (${context.routeType})`,
    error instanceof Error ? error.message : String(error),
    request.path,
  );
}
