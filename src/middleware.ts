import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// The mobile app (Capacitor WebView, origin capacitor://localhost) calls the
// /api pipeline cross-origin with a Bearer token — no cookies — so a permissive
// CORS policy is safe and required for the preflight to pass.
const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
};

export async function middleware(request: NextRequest) {
  const isApi = request.nextUrl.pathname.startsWith("/api");

  // Answer the CORS preflight directly with the right headers.
  if (isApi && request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: CORS });
  }

  const res = await updateSession(request);
  if (isApi) {
    for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  }
  return res;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public assets
     */
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
