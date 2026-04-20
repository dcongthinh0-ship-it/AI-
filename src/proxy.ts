import { NextResponse, type NextRequest } from "next/server";

function buildUnauthorizedResponse() {
  return new NextResponse("Authentication required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="RelayOps Internal"',
    },
  });
}

export function proxy(request: NextRequest) {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !password) {
    return new NextResponse("Admin credentials are not configured.", {
      status: 503,
    });
  }

  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Basic ")) {
    return buildUnauthorizedResponse();
  }

  const encodedCredentials = authorization.replace("Basic ", "");
  const [providedUsername, providedPassword] = atob(encodedCredentials).split(":");

  if (providedUsername !== username || providedPassword !== password) {
    return buildUnauthorizedResponse();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/internal/:path*", "/api/internal/:path*"],
};
