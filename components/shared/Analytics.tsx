'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';

// Google Analytics and Microsoft Clarity are configured inside this Tag Manager
// container, so don't add them here as well or visits get counted twice.
const GTM_ID = 'GTM-5W6BQ4DK';
const GA_ID = 'G-6CFFVBV5ZN';

function sendEvent(name: string, params: Record<string, unknown>) {
  const w = window as unknown as { dataLayer?: unknown[] };
  const dataLayer = (w.dataLayer = w.dataLayer || []);
  // Google's tag only reads commands pushed as an `arguments` object.
  const gtag: (...args: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  gtag('event', name, { send_to: GA_ID, from_page: window.location.pathname, ...params });
}

// Records clicks on booking links ("book_click") and on phone, email or
// directions links ("contact_click").
function trackClick(event: MouseEvent) {
  const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!link || window.location.pathname.startsWith('/admin')) return;
  const url = new URL(link.href);
  const method =
    url.protocol === 'tel:' ? 'phone'
    : url.protocol === 'mailto:' ? 'email'
    : /(^|\.)google\.com$/.test(url.hostname) && url.pathname.startsWith('/maps') ? 'directions'
    : null;
  if (method) {
    sendEvent('contact_click', { method });
    return;
  }

  const toBooking =
    (url.origin === window.location.origin && url.pathname === '/book') ||
    url.hostname === 'book.squareup.com';
  if (!toBooking) return;

  sendEvent('book_click', {
    service: url.searchParams.get('service') || 'general',
    button_text: link.textContent?.trim().slice(0, 80),
  });
}

const noSubscribe = () => () => {};
// Only count visits to the real website, not localhost or preview addresses.
const onLiveSite = () => /(^|\.)gardenias-healthcare\.net$/.test(window.location.hostname);

export default function Analytics() {
  const pathname = usePathname();
  const live = useSyncExternalStore(noSubscribe, onLiveSite, () => false);

  useEffect(() => {
    if (!live) return;
    // Capture phase, so the click is recorded before the page changes.
    document.addEventListener('click', trackClick, true);
    return () => document.removeEventListener('click', trackClick, true);
  }, [live]);

  if (!live || pathname?.startsWith('/admin')) return null;

  return (
    <Script id="gtm" strategy="afterInteractive">
      {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
    </Script>
  );
}
