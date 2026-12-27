import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "./lib/env";
// Keeps the login fresh and sends signed-out visitors to the login page.
// The real checks are in lib/auth.ts and in the database rules.
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const db = createServerClient(env.url(), env.publishable(), {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await db.auth.getUser();
  if (!data.user) return NextResponse.redirect(new URL("/login", req.url));
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
export const config = { matcher: ["/admin/:path*"] };
