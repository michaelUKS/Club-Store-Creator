import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/password-session";

export function proxy(request: NextRequest) {
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  const isDashboard = request.nextUrl.pathname.startsWith("/dashboard");

  // This is only a quick unauthenticated-request gate. The dashboard itself
  // verifies the signed token. Do not redirect /login based on cookie presence:
  // an expired or forged cookie would otherwise create a /login <-> /dashboard loop.
  if (isDashboard && !hasSessionCookie) {
    const destination = request.nextUrl.clone();
    destination.pathname = "/login";
    destination.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(destination);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
