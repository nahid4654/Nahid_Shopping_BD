import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CUSTOM_ADMIN_PATH = process.env.ADMIN_BASE_PATH || '/admin';
const IS_PROD = process.env.NODE_ENV === 'production';

// These pages are rendered per request (force-dynamic), so Next.js can add the nonce to their scripts.
// Other pages are built ahead of time and have no nonce; a nonce policy would block all their JavaScript.
function supportsNonce(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname === '/admin' ||
    pathname.startsWith('/ad/') ||
    pathname.startsWith('/lp/')
  );
}

function buildCspHeader(nonce: string | null): string {
  const inline = nonce ? `'nonce-${nonce}'` : `'unsafe-inline'`;
  const strict = nonce ? ` 'strict-dynamic'` : '';
  const scriptSrc = IS_PROD
    ? `script-src 'self' ${inline}${strict} https://challenges.cloudflare.com https://connect.facebook.net https://apis.google.com https://*.firebaseapp.com`
    : `script-src 'self' ${inline} 'unsafe-eval' https://challenges.cloudflare.com https://connect.facebook.net https://apis.google.com https://*.firebaseapp.com`;

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https: https://apis.google.com https://*.firebaseapp.com",
    "frame-src https://challenges.cloudflare.com https://nahid-shopping-bd.firebaseapp.com https://accounts.google.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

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

  const nonce = supportsNonce(pathname) ? btoa(crypto.randomUUID()) : null;
  const cspHeader = buildCspHeader(nonce);

  const requestHeaders = new Headers(req.headers);
  if (nonce) requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', cspHeader);

  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set('Content-Security-Policy', cspHeader);
  return res;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
