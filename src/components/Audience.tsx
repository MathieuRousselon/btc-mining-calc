'use client';

import { Analytics, type BeforeSend } from '@vercel/analytics/next';

const publicPage: BeforeSend = (event) => {
  if (event.type !== 'pageview' || navigator.doNotTrack === '1') return null;
  const url = new URL(event.url, window.location.origin);
  if (url.origin !== window.location.origin ||
      !/^\/(?:carte|materiel|outils|solo|pools|securite|mentions-legales|sources|api-docs|pays\/[a-z]{2})?$/.test(url.pathname)) {
    return null;
  }
  return { ...event, url: url.origin + url.pathname };
};

export default function Audience() {
  return <Analytics beforeSend={publicPage} />;
}
