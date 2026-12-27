import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate only (no DB): bounce obviously signed-out users away from
 * private pages early. Real authorisation happens in each page/action via
 * requireUser()/requireStaff().
 */
export function proxy(req: NextRequest) {
  if (!req.cookies.has("shala_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/me/:path*", "/admin/:path*"] };
