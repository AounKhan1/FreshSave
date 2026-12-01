import { NextResponse, type NextRequest } from "next/server";

// Cheap gate: bounce signed-out visitors before rendering protected areas.
// Real role checks happen on the server in every page and action (src/lib/auth.ts).
const PROTECTED = ["/dashboard", "/admin", "/checkout", "/orders", "/favourites", "/account"];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname !== "/admin/login" && PROTECTED.some(p => pathname === p || pathname.startsWith(p + "/")) && !req.cookies.has("fs_session")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.startsWith("/admin") ? "/admin/login" : "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next|api|favicon|.*\\.).*)"] };
