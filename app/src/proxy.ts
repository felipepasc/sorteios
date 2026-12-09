import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIES = [
    "sorteios.session_token",
    "__Secure-sorteios.session_token",
];

export function proxy(request: NextRequest) {
    const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
    const { pathname, search } = request.nextUrl;

    if (pathname === "/") {
        return hasSession ? NextResponse.redirect(new URL("/sorteios", request.url)) : NextResponse.next();
    }

    if (hasSession) {
        return NextResponse.next();
    }

    const login = new URL("/entrar", request.url);
    login.searchParams.set("volta", `${pathname}${search}`);

    return NextResponse.redirect(login);
}

export const config = {
    matcher: [
        "/",
        "/sorteios",
        "/sorteios/:path*",
        "/s/:path*",
        "/bem-vindo",
        "/conta",
    ],
};
