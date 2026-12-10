'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { trackEvent } from '@/lib/track';

export default function TelemetryTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname && pathname !== '/maintenance') {
      trackEvent('page_view', pathname);
    }
  }, [pathname]);

  return null;
}
