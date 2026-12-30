import { reportFailure } from '@/lib/reportFailure';

// Script crashes in the visitor's browser. Errors from other people's scripts
// and browser extensions are ignored.
const ours = (stack: string | undefined) => !!stack && stack.includes('/_next/');

window.addEventListener('error', (event) => {
  if (ours(event.error?.stack)) reportFailure('A page script crashed', event.error);
});
window.addEventListener('unhandledrejection', (event) => {
  if (ours(event.reason?.stack)) reportFailure('A page action failed', event.reason);
});
