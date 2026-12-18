import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

const PUBLIC = new Set(["/", "/revisa-email", "/entrar"]);

export default auth((req) => {
  const logged = Boolean(req.auth);
  const { pathname } = req.nextUrl;
  const perfil = req.auth?.user?.perfil;

  if (!logged && !PUBLIC.has(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  if (logged && (pathname.startsWith("/admin") || pathname.startsWith("/propietaria")) && perfil !== "ADMIN") {
    const url = req.nextUrl.clone();
    url.pathname = "/cuenta";
    return NextResponse.redirect(url);
  }

  if (logged && perfil !== "ADMIN" && (pathname === "/kyc" || pathname.startsWith("/cuenta/cartera") || pathname.startsWith("/cuenta/distribuciones"))) {
    const url = req.nextUrl.clone();
    url.pathname = "/cuenta";
    return NextResponse.redirect(url);
  }

  if (logged && pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = perfil === "ADMIN" ? "/admin" : "/cuenta";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|wallets|config).*)"],
};
