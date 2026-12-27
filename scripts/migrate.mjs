// Runs before each build. With a database address it applies new files in db/migrations.
// Without one (the normal live setup) the owner pastes the SQL into Supabase, and this only checks that it was done.
import { readdirSync, readFileSync } from "node:fs";
import postgres from "postgres";
const e = process.env, stop = (m) => { console.error("\nONEPAD SETUP: " + m + "\n"); process.exit(1); };
const address = e.POSTGRES_URL_NON_POOLING || e.DATABASE_URL || e.POSTGRES_URL;
if (address) await migrate(address); else await check();

async function check() {
  const url = e.SUPABASE_URL || e.NEXT_PUBLIC_SUPABASE_URL, secret = e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY;
  const pub = e.SUPABASE_PUBLISHABLE_KEY || e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || e.SUPABASE_ANON_KEY || e.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const missing = [["SUPABASE_URL", url], ["SUPABASE_PUBLISHABLE_KEY", pub], ["SUPABASE_SECRET_KEY", secret]].filter(([, v]) => !v).map(([n]) => n);
  if (missing.length) { if (e.VERCEL) stop("add these in Vercel, then redeploy: " + missing.join(", ")); console.log("No database set, so the database check was skipped."); return; }
  if (pub.startsWith("sb_secret_") || secret.startsWith("sb_publishable_")) stop("SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY are swapped.");
  let base; try { base = new URL(url).origin; } catch { stop("SUPABASE_URL should look like https://abcd.supabase.co"); }
  if (url.replace(/\/$/, "") !== base) stop("SUPABASE_URL should end at .supabase.co, with nothing after it.");
  const ask = async (key) => { try { return await fetch(base + "/rest/v1/settings?select=id", { headers: { apikey: key }, signal: AbortSignal.timeout(20000) }); } catch { stop("no answer from SUPABASE_URL. Check the address, and that the Supabase project is not paused."); } };
  const r = await ask(secret);
  if (r.status === 404) stop("the database is empty. Paste the setup SQL into Supabase, run it, then redeploy.");
  if (!r.ok) stop("Supabase refused SUPABASE_SECRET_KEY. Copy it again, then redeploy.");
  const p = await ask(pub), why = await p.json().catch(() => ({}));
  if (/api key/i.test(why.message ?? "")) stop("Supabase did not accept SUPABASE_PUBLISHABLE_KEY. Copy it again, then redeploy.");
  console.log("Database is connected and set up.");
}

async function migrate(address) {
  const clean = new URL(address); clean.search = "";
  const local = ["127.0.0.1", "localhost"].includes(clean.hostname);
  const sql = postgres(clean.toString(), { max: 1, prepare: false, ssl: local ? false : "require", onnotice() {} });
  try {
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(724000)`;
      await tx`create schema if not exists onepad_meta`;
      await tx`create table if not exists onepad_meta.migrations (name text primary key, at timestamptz not null default now())`;
      await tx`alter table onepad_meta.migrations enable row level security`;
      const done = new Set((await tx`select name from onepad_meta.migrations`).map((r) => r.name));
      for (const f of readdirSync("db/migrations").filter((f) => f.endsWith(".sql")).sort()) {
        if (done.has(f)) continue;
        await tx.unsafe(readFileSync(`db/migrations/${f}`, "utf8"));
        await tx`insert into onepad_meta.migrations (name) values (${f})`;
        console.log("Database updated:", f);
      }
      await tx`notify pgrst, 'reload schema'`;
    });
  } finally { await sql.end(); }
}
