import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Run on every route except static files and images,
     * since those never need an auth check.
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
