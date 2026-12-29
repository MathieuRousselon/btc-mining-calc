export const poolsEnabled = (process.env.NEXT_PUBLIC_HOST_PLATFORM || 'vercel') === 'vercel' && process.env.ENABLE_POOLS === 'true';
