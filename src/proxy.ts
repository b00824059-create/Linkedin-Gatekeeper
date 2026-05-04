import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);

export const proxy = clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) await auth.protect();
});

export const config = {
  matcher: [
    // Skip Next internals & static assets, run on everything else
    "/((?!_next|.*\\.[\\w]+$).*)",
    // Always run for API/route handlers
    "/(api|trpc)(.*)",
  ],
};
