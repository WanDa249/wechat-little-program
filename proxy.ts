import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export function proxy(request: NextRequest) {
    const host = request.headers.get("host") || "";
    const isAdminHost = host.endsWith(":3001");
    const isAdminStandalone = process.env.ADMIN_STANDALONE === "true" || isAdminHost;

    if (!isAdminStandalone) {
        return NextResponse.next();
    }

    const { pathname } = request.nextUrl;

    if (
        pathname.startsWith("/admin") ||
        pathname.startsWith("/api") ||
        pathname.startsWith("/uploads") ||
        pathname.startsWith("/_next") ||
        pathname.startsWith("/pic") ||
        pathname.startsWith("/maps") ||
        pathname === "/favicon.ico"
    ) {
        return NextResponse.next();
    }

    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    url.search = "";
    return NextResponse.redirect(url);
}

export const config = {
    matcher: ["/((?!_next/static|_next/image).*)"]
};
