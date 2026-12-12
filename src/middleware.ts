import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const match = request.nextUrl.pathname.match(/^\/(\d{4})-yearly-horoscope\/([a-z-]+)\/?$/i);
  if (!match) return NextResponse.next();

  const destination = request.nextUrl.clone();
  destination.pathname = `/yearly-horoscope/${match[2].toLowerCase()}`;
  destination.searchParams.set("year", match[1]);
  return NextResponse.rewrite(destination);
}

export const config = {
  matcher: ["/:path*"],
};
