'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';

// Google Analytics and Microsoft Clarity are configured inside this Tag Manager
// container, so don't add them here as well or visits get counted twice.
const GTM_ID = 'GTM-5W6BQ4DK';

const noSubscribe = () => () => {};
// Only count visits to the real website, not localhost or preview addresses.
const onLiveSite = () => /(^|\.)gardenias-healthcare\.net$/.test(window.location.hostname);

export default function Analytics() {
  const pathname = usePathname();
  const live = useSyncExternalStore(noSubscribe, onLiveSite, () => false);

  if (!live || pathname?.startsWith('/admin')) return null;

  return (
    <Script id="gtm" strategy="afterInteractive">
      {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
    </Script>
  );
}
