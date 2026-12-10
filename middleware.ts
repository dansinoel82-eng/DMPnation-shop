import { NextRequest, NextResponse } from "next/server";
import { COOKIE, readSession } from "@/lib/session";

export async function middleware(req: NextRequest) {
  const s = await readSession(req.cookies.get(COOKIE)?.value);
  if (s && s.role !== "client") return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ detail: "Accès refusé." }, { status: s ? 403 : 401 });
  }
  return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
