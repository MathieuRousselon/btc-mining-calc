import { NextRequest, NextResponse } from 'next/server';

export async function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // Toujours autoriser les fichiers statiques, les APIs et la page /maintenance elle-même
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname === '/maintenance' ||
    pathname === '/favicon.ico' ||
    pathname === '/sitemap.xml' ||
    pathname === '/robots.txt' ||
    pathname.endsWith('.html') ||
    pathname.endsWith('.svg') ||
    pathname.endsWith('.png')
  ) {
    return NextResponse.next();
  }

  // Bypass admin via ?bypass=TON_ADMIN_SECRET (pose un cookie de session admin)
  const adminSecret = process.env.ADMIN_SECRET;
  const bypassParam = searchParams.get('bypass');
  if (adminSecret && bypassParam === adminSecret) {
    const cleanUrl = req.nextUrl.clone();
    cleanUrl.searchParams.delete('bypass');
    const res = NextResponse.redirect(cleanUrl);
    res.cookies.set('hashatlas_admin_bypass', adminSecret, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 jours
    });
    return res;
  }

  // Vérifier si le cookie de bypass est présent
  const bypassCookie = req.cookies.get('hashatlas_admin_bypass')?.value;
  if (adminSecret && bypassCookie === adminSecret) {
    return NextResponse.next();
  }

  // Vérifier l'état de maintenance via variable d'environnement ou endpoint interne
  let isMaintenance = process.env.MAINTENANCE_MODE === 'true';

  if (!isMaintenance) {
    try {
      const statusUrl = new URL('/api/maintenance', req.url);
      const statusRes = await fetch(statusUrl, { cache: 'no-store' });
      if (statusRes.ok) {
        const data = await statusRes.json();
        isMaintenance = Boolean(data.enabled);
      }
    } catch {
      // En cas d'erreur réseau interne, on laisse passer
    }
  }

  if (isMaintenance) {
    const maintUrl = req.nextUrl.clone();
    maintUrl.pathname = '/maintenance';
    return NextResponse.rewrite(maintUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)'],
};
