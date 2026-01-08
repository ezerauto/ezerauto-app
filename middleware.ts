import { NextResponse, type NextRequest } from "next/server";

const REALM = "EzerAuto Staff";

function requiresProtection(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/app")) {
    return true;
  }

  if (pathname.startsWith("/api/export-requests") && request.method !== "POST") {
    return true;
  }

  return false;
}

export function middleware(request: NextRequest) {
  if (!requiresProtection(request)) {
    return NextResponse.next();
  }

  const username = process.env.STAFF_BASIC_AUTH_USER;
  const password = process.env.STAFF_BASIC_AUTH_PASS;

  if (!username || !password) {
    // If credentials are not configured we allow access but log a warning.
    if (process.env.NODE_ENV !== "production") {
      console.warn("STAFF_BASIC_AUTH_USER/PASS not set; skipping staff guard.");
    }
    return NextResponse.next();
  }

  const credentials = `${username}:${password}`;
  const encoded = typeof btoa === "function"
    ? btoa(credentials)
    : (globalThis as { Buffer?: { from: (input: string) => { toString: (encoding: string) => string } } }).Buffer
        ?.from(credentials)
        .toString("base64") ?? credentials;
  const expected = `Basic ${encoded}`;
  const header = request.headers.get("authorization");

  if (header === expected) {
    return NextResponse.next();
  }

  return new NextResponse("Authentication required", {
    status: 401,
    headers: {
      "WWW-Authenticate": `Basic realm="${REALM}"`,
    },
  });
}

export const config = {
  matcher: ["/app/:path*", "/api/export-requests/:path*"],
};
