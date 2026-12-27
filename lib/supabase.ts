import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env } from "./env";

/** Acts as the signed-in person, so the database rules apply. */
export async function userDb() {
  const store = await cookies();
  return createServerClient(env.url(), env.publishable(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => { try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* pages can't set cookies; proxy.ts does it */ } },
    },
  });
}
/** Full access. Only for the public site, private links and invites, each of which limits what it reads. */
export const serverDb = () => createClient(env.url(), env.secret(), { auth: { persistSession: false, autoRefreshToken: false } });
