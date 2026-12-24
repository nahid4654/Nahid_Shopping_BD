import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CUSTOM_ADMIN_PATH = process.env.ADMIN_BASE_PATH || '/admin';
const IS_PROD = process.env.NODE_ENV === 'production';

function buildCspHeader(): string {
  const scriptSrc = IS_PROD
    ? "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://connect.facebook.net https://apis.google.com https://*.firebaseapp.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://connect.facebook.net https://apis.google.com https://*.firebaseapp.com";

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https: https://apis.google.com https://*.firebaseapp.com",
    "frame-src 'self' https://challenges.cloudflare.com https://nahid-shopping-bd.firebaseapp.com https://accounts.google.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/__/auth/')) {
    return NextResponse.next();
  }

  if (CUSTOM_ADMIN_PATH !== '/admin' && (pathname === '/admin' || pathname.startsWith('/admin/'))) {
    return new NextResponse('Not Found', { status: 404 });
  }

  if (
    pathname.startsWith('/api/') &&
    !pathname.includes('/upload') &&
    ['POST', 'PUT', 'PATCH'].includes(req.method)
  ) {
    const len = Number(req.headers.get('content-length') || 0);
    if (len > 16 * 1024) {
      return NextResponse.json({ error: 'Payload exceeds 16 KB security limit' }, { status: 413 });
    }
  }

  const cspHeader = buildCspHeader();
  const res = NextResponse.next();
  res.headers.set('Content-Security-Policy', cspHeader);
  return res;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|__/auth/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
