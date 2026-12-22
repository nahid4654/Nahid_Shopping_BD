import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const CUSTOM_ADMIN_PATH = process.env.ADMIN_BASE_PATH || '/admin';
const IS_PROD = process.env.NODE_ENV === 'production';

function buildCspHeader(nonce: string): string {
  // Production: strict nonce-based script-src with NO 'unsafe-inline' and NO 'unsafe-eval'
  const scriptSrc = IS_PROD
    ? `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com https://connect.facebook.net`
    : `script-src 'self' 'nonce-${nonce}' 'unsafe-eval' https://challenges.cloudflare.com https://connect.facebook.net`;

  return [
    "default-src 'self'",
    scriptSrc,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https:",
    "frame-src https://challenges.cloudflare.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Stealth Admin Gate: if owner sets a custom path, return 404 on /admin probes
  if (CUSTOM_ADMIN_PATH !== '/admin' && (pathname === '/admin' || pathname.startsWith('/admin/'))) {
    return new NextResponse('Not Found', { status: 404 });
  }

  // Enforce 16 KB body size limit on API write endpoints (except file uploads)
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

  const nonce = btoa(crypto.randomUUID());
  const cspHeader = buildCspHeader(nonce);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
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
