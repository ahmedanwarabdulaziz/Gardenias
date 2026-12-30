import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { getBookingSettings, getServiceDirectUrl } from '@/lib/bookingSettingsServer';
import { applyRemember, SESSION_ONLY_COOKIE } from '@/lib/supabase/remember';

// Pages: everything under /admin/dashboard (NOT /admin itself — that's the
// login page, which must stay reachable while logged out).
const PROTECTED_PAGE_PREFIXES = ['/admin/dashboard'];

// API routes: admin-only business data. Deliberately does NOT include
// /api/square/availability, /save-card, /bookings, or /service-staff —
// those are called by the public, unauthenticated booking flow
// (components/booking/BookingFlow.tsx) and must stay reachable by guests.
const PROTECTED_API_ROUTES = [
  '/api/admin',
  '/api/square/team',
  '/api/square/services',
];

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Redirect to Square here, before any page is drawn. The admin test preview
  // goes through to the page, which checks who is asking.
  if (pathname === '/book') {
    if (searchParams.get('preview') === 'api') return NextResponse.next();
    const settings = await getBookingSettings();
    if (settings.mode !== 'direct') return NextResponse.next();
    const service = searchParams.get('service');
    const url = (service && (await getServiceDirectUrl(service))) || settings.directUrl;
    return NextResponse.redirect(url, 307);
  }

  const isProtectedPage = PROTECTED_PAGE_PREFIXES.some((p) => pathname.startsWith(p));
  const isProtectedApi = PROTECTED_API_ROUTES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!isProtectedPage && !isProtectedApi) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, applyRemember(request.cookies.has(SESSION_ONLY_COOKIE), value, options))
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
    isAdmin = profile?.role === 'admin';
  }

  if (isAdmin) {
    return response;
  }

  if (isProtectedApi) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: user ? 403 : 401 });
  }

  const loginUrl = new URL('/admin', request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/book', '/admin/dashboard/:path*', '/api/admin/:path*', '/api/square/team', '/api/square/services'],
};
