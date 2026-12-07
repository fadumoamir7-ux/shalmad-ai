import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = ["/dashboard", "/studio", "/app", "/admin"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!needsAuth) {
    return NextResponse.next();
  }

  const session = request.cookies.get("shalmad_session")?.value;
  if (!session) {
    const url = request.nextUrl.clone();
    url.pathname = "/signin";
    const nextPath =
      pathname.startsWith("/app") ? "/dashboard" : pathname;
    url.searchParams.set("next", nextPath);
    return NextResponse.redirect(url);
  }

  // Role authorization for /admin/* is enforced in server layouts and API
  // handlers (requireAdmin). Cookie presence alone is not authorization.
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/studio/:path*",
    "/app/:path*",
    "/admin/:path*",
  ],
};
