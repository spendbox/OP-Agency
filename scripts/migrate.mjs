// Runs before each build. With a database address it applies new files in db/migrations.
// Without one (the normal live setup) the owner pastes the SQL into Supabase, and this only checks that it was done.
import { readdirSync, readFileSync } from "node:fs";
import postgres from "postgres";
const e = process.env, stop = (m) => { console.error("\nONEPAD SETUP: " + m + "\n"); process.exit(1); };
const address = e.POSTGRES_URL_NON_POOLING || e.DATABASE_URL || e.POSTGRES_URL;
if (address && !e.VERCEL) await migrate(address); else await check(); // on Vercel the owner runs the SQL, so only check

async function check() {
  const get = (...names) => names.map((n) => e[n]?.trim().replace(/^["']|["']$/g, "").trim()).find(Boolean);
  const url = get("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"), secret = get("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY");
  const pub = get("SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY");
  const missing = [["SUPABASE_URL", url], ["SUPABASE_PUBLISHABLE_KEY", pub], ["SUPABASE_SECRET_KEY", secret]].filter(([, v]) => !v).map(([n]) => n);
  if (e.VERCEL) console.log("Found:", ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"].filter((n) => !missing.includes(n)).join(", ") || "none of the three variables");
  if (missing.length) { if (e.VERCEL) stop("add these in Vercel, then redeploy: " + missing.join(", ")); console.log("No database set, so the database check was skipped."); return; }
  if (pub.startsWith("sb_secret_") || secret.startsWith("sb_publishable_")) stop("SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY are swapped.");
  let base; try { base = new URL(url).origin; } catch { stop("SUPABASE_URL should look like https://abcd.supabase.co"); }
  if (/^(www\.)?supabase\.com$/.test(new URL(base).hostname)) stop("SUPABASE_URL is the address of the Supabase dashboard. Press Connect in Supabase and copy the project URL, like https://abcd.supabase.co");
  if ([secret, pub].some((k) => /[^\x21-\x7e]/.test(k))) stop("one of the keys has a space, a line break or hidden dots in it. Use the copy button in Supabase, not the hidden text.");
  // Older Supabase keys start with eyJ and say inside which project and role they are for
  const inside = (k) => { try { return k.startsWith("eyJ") ? JSON.parse(Buffer.from(k.split(".")[1], "base64url").toString()) : {}; } catch { return {}; } };
  const old = inside(secret), project = new URL(base).hostname.split(".")[0];
  if (old.role === "anon") stop("SUPABASE_SECRET_KEY holds the public (anon) key. Copy the secret key, which starts with sb_secret_, or the service_role key.");
  for (const [n, k] of [["SUPABASE_SECRET_KEY", old], ["SUPABASE_PUBLISHABLE_KEY", inside(pub)]]) if (k.ref && k.ref !== project) stop(`${n} is from a different Supabase project than SUPABASE_URL. Copy all three values from the same project.`);
  if (!/^(sb_secret_|eyJ)/.test(secret)) stop("SUPABASE_SECRET_KEY is not a Supabase secret key. It should start with sb_secret_. The database password and the JWT secret do not work here.");
  const ask = async (key) => { try { return await fetch(base + "/rest/v1/settings?select=id", { headers: { apikey: key, ...(key.startsWith("eyJ") && { Authorization: "Bearer " + key }) }, signal: AbortSignal.timeout(20000) }); } catch { stop("no answer from SUPABASE_URL. Check the address, and that the Supabase project is not paused."); } };
  const r = await ask(secret);
  if (r.status === 404) stop("the database is empty. Paste the setup SQL into Supabase, run it, then redeploy.");
  if (!r.ok) {
    const said = (await r.text()).slice(0, 300).replaceAll(secret, "[key]"), kind = secret.startsWith("eyJ") ? "an older eyJ key" : "an sb_secret_ key";
    stop(`Supabase refused SUPABASE_SECRET_KEY (code ${r.status}, ${kind}, ${secret.length} characters, project ${project}). Supabase said: ${said}`);
  }
  const book = await fetch(base + "/rest/v1/playbook?select=id&limit=1", { headers: { apikey: secret, ...(secret.startsWith("eyJ") && { Authorization: "Bearer " + secret }) }, signal: AbortSignal.timeout(20000) }).catch(() => null);
  if (book?.status === 404) stop("this version needs the playbook SQL. Paste 0002_playbook.sql into Supabase, press Run, then redeploy. Your website stays as it is until then.");
  if (!book?.ok) stop("the playbook table did not answer. Redeploy in a minute.");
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
