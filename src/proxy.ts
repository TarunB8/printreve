import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Add baseline security headers
  const response = NextResponse.next();
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  // Protect Admin UI Pages: /admin, /admin/*
  // Allow /admin/login without redirection
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    const allCookies = request.cookies.getAll();
    const hasAdminToken = request.cookies.has('printreve-admin-token');
    const hasAccessToken = request.cookies.has('sb-access-token');
    const hasSupabaseCookie = allCookies.some((c) => c.name.includes('-auth-token'));

    if (!hasAdminToken && !hasAccessToken && !hasSupabaseCookie) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
