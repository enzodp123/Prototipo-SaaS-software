import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export const config = {
    matcher: [
        /*
         * Match all paths except for:
         * 1. /api routes
         * 2. /_next (Next.js internals)
         * 3. /_static (inside /public)
         * 4. all root files inside /public (e.g. /favicon.ico)
         */
        "/((?!api/|_next/|_static/|_vercel|[\\w-]+\\.\\w+).*)",
    ],
};

export default async function middleware(req: NextRequest) {
    const url = req.nextUrl;
    let hostname = req.headers.get("host")!;

    // Handle local development
    const searchParams = req.nextUrl.searchParams.toString();
    const path = `${url.pathname}${searchParams.length > 0 ? `?${searchParams}` : ""
        }`;

    // Default to localhost:3000 for local dev if env not set
    const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";

    // Check if we are on the root domain (including www)
    if (
        hostname === rootDomain ||
        hostname === `www.${rootDomain}`
        // On localhost, hostname is just localhost:3000, which matches rootDomain
    ) {
        // If we are on the root domain, we let the request pass through to src/app/page.tsx
        // or rewrite to a marketing page if we separate structure later.
        return NextResponse.next();
    }

    // Extract subdomain
    // e.g. hostname = "demo.barberia.com", rootDomain = "barberia.com"
    // subdomain = "demo"
    // on localhost: hostname = "demo.localhost:3000", rootDomain = "localhost:3000"
    // subdomain = "demo"

    const subdomain = hostname.replace(`.${rootDomain}`, "");

    // Rewrite to /[domain]/path
    // This allows src/app/[domain]/page.tsx to handle the request
    console.log(`Rewriting ${hostname}${path} to /${subdomain}${path}`);
    return NextResponse.rewrite(new URL(`/${subdomain}${path}`, req.url));
}
