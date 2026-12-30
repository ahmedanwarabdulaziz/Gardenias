import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/safeNext';

// Landing point for Supabase email confirmation / magic links.
// The email links carry a token_hash, which works on any device; a "code" only
// works in the browser that started the sign-up.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const next = safeNext(searchParams.get('next'));

  if (code || tokenHash) {
    const supabase = await createClient();
    const { error } = tokenHash
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'email' })
      : await supabase.auth.exchangeCodeForSession(code!);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error('Email confirmation link did not work:', error.message);
  }

  return NextResponse.redirect(`${origin}/account/login?error=confirmation_failed`);
}
