import NextAuth from "next-auth";
import { authConfig } from "./lib/auth.config";
import { NextResponse } from "next/server";

const { auth } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
});

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const { pathname } = req.nextUrl;

  const isLoginPage = pathname === "/login";
  const isProtectedApi =
    pathname.startsWith("/api/extract") ||
    pathname.startsWith("/api/summary") ||
    pathname.startsWith("/api/chat") ||
    pathname.startsWith("/api/ocr");

  // ── Protected API routes: return 401 JSON for unauthenticated requests ──
  if (isProtectedApi && !isLoggedIn) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in to use this feature." },
      { status: 401 }
    );
  }

  // ── Page routes: redirect to /login if not authenticated ───────────────
  if (!isLoggedIn && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  // ── Redirect authenticated user away from login page ───────────────────
  if (isLoggedIn && isLoginPage) {
    return NextResponse.redirect(new URL("/", req.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  // Match all routes EXCEPT:
  //   - Next.js internals (_next/static, _next/image)
  //   - favicon.ico
  //   - /api/auth/** (NextAuth internal endpoints — must stay public)
  //   - /api/register (public registration endpoint)
  //   - Static image files
  // This means /api/extract, /api/summary, /api/chat ARE matched and protected.
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|api/auth|api/register|.*\\.(?:png|jpg|jpeg|gif|svg|ico)$).*)",
  ],
};