export function trackEvent(
  type: 'page_view' | 'simulate_coin' | 'select_country' | 'affiliate_click',
  label: string
) {
  if (typeof window === 'undefined') return;
  try {
    fetch('/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, label }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Silencieux
  }
}
